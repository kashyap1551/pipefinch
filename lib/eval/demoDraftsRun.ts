import { APICallError, NoObjectGeneratedError, RetryError, type LanguageModel } from "ai";
import { OWNER_RUN } from "../ai/allowance";
import { sentSchema } from "../ai/answerFormat";
import { draftApiKey, draftModelName, draftProvider } from "../ai/draftProvider";
import { evalAiReport, isSpendStop } from "../ai/failure";
import { GENERATION_SETTINGS } from "../ai/settings";
import { DEMO_DRAFT_JOBS, preparedSchema, type DemoDraftJob, type PreparedDraft } from "../demo/prepared";
import { buildDraftPrompt, draftEmail, draftSchema, serverDraftDeps, type DraftResult } from "../email/draft";
import { checkDraft } from "../email/draftCheck";
import { DRAFT_MESSAGES } from "../email/draftMessages";
import { LANGUAGES, type Draft, type DraftInput } from "../email/draftTypes";
import { readEmailInstructions } from "../email/instructions";
import { dollars, estimateLines, PRICE_PER_MILLION, RUN_CAP_USD, usd, worstCallUsd } from "./cost";
import { readRedo, type RedoRecord, type RedoStore } from "./demoDraftsRedo";
import { emailRequestHash } from "./emailRun";

// `npm run demo:drafts`: the AI writes one first email for each invented demo lead, ONCE, and our checks judge each. Accepted drafts
// are kept in lib/demo/preparedDrafts.json; a rejected one is printed with its reasons and not kept. Each call goes the way of
// POST /api/draft (draftEmail: the approved instructions, the same request, model, settings and checks). A real run needs
// AI_ENABLED=true and DEMO_DRAFTS_GO=yes, which only the owner sets. It can be stopped and started again.
//
// PF-42: `--redo-all` asks once more for every job that has an entry in the file, with the provider the settings name. A new draft
// replaces the old one only if today's checks pass it; it is marked `reviewed: false` (the demo shows it only once the reviewer has
// read it), and the old draft goes to a side file first. A refused new draft is printed, the old one stays, and both are marked with
// the hash of the request so that the same run started again does not ask (or pay) twice. `--dry` makes no call.

const FILE = "lib/demo/preparedDrafts.json";
const COMMAND = "AI_ENABLED=true DEMO_DRAFTS_GO=yes npm run demo:drafts";

/** Groq's documented limits for openai/gpt-oss-120b. Source and date: docs/DECISIONS.md, "Prepared AI drafts for the demo leads (PF-17)". */
export const GROQ_LIMITS = { requestsPerMinute: 30, tokensPerMinute: 8000, requestsPerDay: 1000, tokensPerDay: 200_000 } as const;

/** A minute and a second: our clock and the service's need not agree to the millisecond. */
const WINDOW_MS = 61_000;
/** Seconds the plan allows for one minute's window, its calls included: only for the run time said beforehand. */
const MINUTE_SECONDS = 65;
/** After a 429: how often the same draft is asked again, the wait where the answer names none, and the longest wait sat through. */
const RETRIES_429 = 2;
const DEFAULT_WAIT_MS = 60_000;
const MAX_WAIT_MS = 10 * 60_000;

/**
 * The most tokens one request can use: what is sent, counted generously (three characters a token), and the longest answer we allow.
 * Groq does not say whether the allowed answer or the answer given counts against a minute, so a call waits until the larger fits.
 */
export function requestReserve(input: DraftInput): number {
  const sent = readEmailInstructions() + buildDraftPrompt(input) + JSON.stringify(sentSchema(draftSchema));
  return Math.ceil(sent.length / 3) + GENERATION_SETTINGS.maxOutputTokens;
}

type Clock = { now: () => number; pause: (ms: number) => Promise<unknown>; waiting?: (ms: number) => void };

/** Keeps the requests and the tokens of the last minute under the limits. */
export function createPacer({ now, pause, waiting }: Clock) {
  let spent: { at: number; tokens: number }[] = [];
  return {
    /** Returns once a request that may use `reserve` tokens fits into the minute. */
    async room(reserve: number) {
      for (;;) {
        const time = now();
        spent = spent.filter((s) => time - s.at < WINDOW_MS);
        const tokens = spent.reduce((sum, s) => sum + s.tokens, 0);
        if (spent.length === 0 || (spent.length < GROQ_LIMITS.requestsPerMinute && tokens + reserve <= GROQ_LIMITS.tokensPerMinute)) return;
        const wait = spent[0].at + WINDOW_MS - time;
        waiting?.(wait);
        await pause(wait);
      }
    },
    /** Counts a request that has just been answered. */
    spent(tokens: number) {
      spent.push({ at: now(), tokens });
    },
  };
}

/** Two calls fit into a minute where a call uses little; one where it uses much. */
function expectedRunTime(calls: number): string {
  if (calls === 0) return "no time, there is nothing to ask for";
  const minutes = (windows: number) => Math.ceil((windows * MINUTE_SECONDS) / 60);
  return `about ${minutes(calls / 2)} to ${minutes(calls)} minutes, plus any wait the AI service asks for`;
}

/** How long a 429 asks us to wait: its `retry-after` header, in seconds. */
function waitAsked(raw: unknown): number {
  const error = RetryError.isInstance(raw) ? raw.lastError : raw;
  const seconds = APICallError.isInstance(error) ? Number.parseFloat(error.responseHeaders?.["retry-after"] ?? "") : NaN;
  return Number.isFinite(seconds) && seconds >= 0 ? Math.ceil(seconds * 1000) : DEFAULT_WAIT_MS;
}

const keyOf = (draft: { leadId: string; language: string }) => `${draft.leadId}\n${draft.language}`;
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const sorted = (drafts: Iterable<PreparedDraft>) => [...drafts].sort((a, b) => compare(a.leadId, b.leadId) || compare(a.language, b.language));
const draftOf = ({ subject, body, factsUsed }: PreparedDraft): Draft => ({ subject, body, factsUsed });

function readFile(text: string | null): PreparedDraft[] | null {
  if (!text?.trim()) return [];
  try {
    const read = preparedSchema.safeParse(JSON.parse(text));
    return read.success ? read.data : null;
  } catch {
    return null;
  }
}

/** A draft in full, with what stands against it. */
function printed(job: DemoDraftJob, draft: Draft, reasons: string[]): string {
  const head = reasons.length ? `rejected ---\nReason: ${reasons.join(" ")}` : "accepted ---";
  const facts = draft.factsUsed.map((f) => `${f.fieldPath} = ${f.value}`).join("; ");
  return `\n--- ${job.leadId} (${job.language}): ${head}\nSubject: ${draft.subject}\n\n${draft.body}\n\nFacts used: ${facts}`;
}

export type DemoDraftOptions = {
  log: (line: string) => void;
  /** The output file's text, or null where there is none. */
  read: () => string | null;
  write: (text: string) => void;
  /** Replaces the model (tests). */
  model?: () => LanguageModel;
  /** Replace the waiting and the clock (tests). */
  pause?: (ms: number) => Promise<unknown>;
  now?: () => number;
  /** Replaces the cost cap of a run with OpenRouter, in US dollars (tests). */
  capUsd?: number;
  /** PF-42: ask once more for every job the file holds. */
  redoAll?: boolean;
  /** PF-43: ask once more for the jobs of the file whose draft today's checks refuse, and for no other. */
  redoRefused?: boolean;
  /** PF-42: print the plan, the estimate and the hash, and make no call. */
  dry?: boolean;
  /** PF-42: where a redo keeps the old and the refused drafts (local-data/demo-drafts-redo.json). */
  store?: RedoStore;
};

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export async function runDemoDrafts(env: Record<string, string | undefined>, options: DemoDraftOptions): Promise<number> {
  const { log, read, write, model, pause = sleep, now = Date.now, capUsd = RUN_CAP_USD, redoAll = false, redoRefused = false, dry = false, store } = options;
  const redo = redoAll || redoRefused; // both replace a draft by a new one that nobody has read
  const kept = readFile(read());
  if (!kept) {
    log(`No call was made. ${FILE} does not have the expected shape: it was left as it is.`);
    return 1;
  }
  const drafts = new Map(kept.map((d) => [keyOf(d), d]));
  const name = draftModelName(env); // PF-38: the model of the provider the drafts are asked of (DRAFT_PROVIDER)
  const provider = draftProvider(env);
  const requestOf = (job: DemoDraftJob) => emailRequestHash(name, [job.input], provider);
  // PF-42: with --redo-all the jobs are those that have an entry; those already redone with this very request are not asked again.
  const inFile = DEMO_DRAFT_JOBS.filter((job) => drafts.has(keyOf(job)));
  // PF-43: with --redo-refused the jobs are those whose draft today's checks refuse (whether or not it was read); one already asked with this very request is not asked again.
  const refusedToday = redoRefused ? inFile.filter((job) => checkDraft(draftOf(drafts.get(keyOf(job))!), job.input).length > 0) : [];
  const redoneAlready = redoAll
    ? inFile.filter((job) => drafts.get(keyOf(job))!.redone === requestOf(job))
    : refusedToday.filter((job) => drafts.get(keyOf(job))!.redoneRefused === requestOf(job));
  const missing = redoAll ? inFile.filter((job) => !redoneAlready.includes(job)) : redoRefused ? refusedToday.filter((job) => !redoneAlready.includes(job)) : DEMO_DRAFT_JOBS.filter((job) => !drafts.has(keyOf(job)));
  const [english, german] = LANGUAGES.map((language) => DEMO_DRAFT_JOBS.filter((j) => j.language === language).length);
  log(`Prepared drafts for the demo leads: ${DEMO_DRAFT_JOBS.length} drafts (${english} English, ${german} German). Provider: ${provider}. Model: ${name}`);
  if (redoAll) {
    log(`In the file already: ${inFile.length}. Calls to make: ${missing.length}.`);
    log(`Already redone with this request: ${redoneAlready.length}. They are not asked for again.`);
  } else if (redoRefused) {
    log(`In the file already: ${inFile.length}. Refused by today's checks: ${refusedToday.length}. Calls to make: ${missing.length}.`);
    log(`Already asked with this request: ${redoneAlready.length}. They are not asked for again.`);
  } else log(`In the file already: ${DEMO_DRAFT_JOBS.length - missing.length}. Calls to make: ${missing.length}.`);
  // PF-40: Groq's minute and day limits are Groq's. With OpenRouter nothing waits for them; the run prints its cost estimate first and keeps a cap.
  const paid = provider === "openrouter";
  if (paid) estimateLines(missing.map((job) => job.input), capUsd).forEach(log);
  else {
    log(`Expected run time: ${expectedRunTime(missing.length)}.`);
    log(`Limits kept to, per minute: ${GROQ_LIMITS.requestsPerMinute} requests and ${GROQ_LIMITS.tokensPerMinute} tokens; per day: ${GROQ_LIMITS.tokensPerDay} tokens.`);
  }

  if (dry) {
    if (missing.length) log(`Request hash of the first job: ${requestOf(missing[0])} (each draft keeps the hash of its own request). All ${missing.length} requests together: ${emailRequestHash(name, missing.map((job) => job.input), provider)}.`);
    log("Dry run: no call was made.");
    return 0;
  }

  const real = serverDraftDeps(env, OWNER_RUN, "demo:drafts");
  if (env.DEMO_DRAFTS_GO !== "yes" || !real.switches.aiEnabled) {
    log(`No call was made. A real run needs both switches, set by the owner for that run: ${COMMAND}`);
    return 0;
  }

  const pacer = createPacer({ now, pause, waiting: (ms) => log(`    waiting ${Math.ceil(ms / 1000)} s to stay inside the minute's limits`) });
  const results = new Map<string, string>();
  const failures: string[] = [];
  let calls = 0;
  let used = 0;
  let added = 0;
  let rejected = 0;
  let unanswered = 0;
  let stopped: string | null = null;
  // PF-42: the old drafts and the refused new ones, kept on the side before the file changes; what was replaced and what was refused.
  const records = new Map<string, RedoRecord>(readRedo(store?.read() ?? null).map((r) => [keyOf(r), r]));
  const keepRecords = () => store?.write(`${JSON.stringify([...records.values()].sort((a, b) => compare(a.leadId, b.leadId) || compare(a.language, b.language)), null, 2)}\n`);
  const replaced = new Set<string>();
  const refusedNew = new Map<string, string>();
  const notAgain = redo ? "jobs already redone with this request are not asked for again" : "drafts in the file are not asked for again";
  let refusedForMoney = false; // PF-38: OpenRouter's 402 (no credits) or 403 (the key's limit is spent)
  let spentUsd = 0; // PF-40: US dollars, counted high; only with OpenRouter

  for (const [index, job] of missing.entries()) {
    const reserve = requestReserve(job.input);
    if (paid && spentUsd + worstCallUsd(job.input) > capUsd) {
      stopped = `Stopped before ${job.leadId} (${job.language}): this run has cost about ${usd(spentUsd)}, and one more call could take it past its cap of ${usd(capUsd)}. No further call was made.`;
      break;
    }
    if (!paid && used + reserve > GROQ_LIMITS.tokensPerDay) {
      stopped = `This run has used ${used} of the day's ${GROQ_LIMITS.tokensPerDay} tokens. Run the same command tomorrow: ${notAgain}.`;
      break;
    }
    let answer: { result: DraftResult; draft?: Draft; wait: number };
    for (let attempt = 0; ; attempt++) {
      if (!paid) await pacer.room(reserve);
      let draft: Draft | undefined;
      let tokens: number | undefined;
      let wait = DEFAULT_WAIT_MS;
      const line = evalAiReport((text) => failures.push(`${job.leadId} (${job.language}): ${text}`), draftApiKey(env));
      const result = await draftEmail(job.input, {
        ...real,
        ...(model ? { model } : {}),
        // We wait and try again ourselves, below: the answer's own wait may be longer than the library sits through.
        maxRetries: 0,
        seen: (written, spent) => {
          draft = written;
          tokens = spent;
        },
        report: (error, context) => {
          if (provider === "openrouter" && isSpendStop(error)) refusedForMoney = true;
          wait = waitAsked(error);
          if (NoObjectGeneratedError.isInstance(error)) tokens = error.usage?.totalTokens;
          line(error, context);
        },
      });
      const kind = result.ok ? null : result.error.kind;
      if (kind !== "not_set_up") calls++;
      // A refused request used no tokens; where we cannot tell, count the most it could have used.
      const counted = kind === "rate_limited" ? 0 : (tokens ?? reserve);
      pacer.spent(counted);
      used += counted;
      // What the call cost, counted high as the eval counts it: every token used at the output price; the whole worst case where the tokens are unknown. A refused request cost nothing.
      if (paid && kind !== "rate_limited") spentUsd += tokens === undefined ? worstCallUsd(job.input) : dollars(0, tokens);
      answer = { result, draft, wait };
      if (kind !== "rate_limited" || attempt >= RETRIES_429 || wait > MAX_WAIT_MS) break;
      log(`    the AI service asks to wait ${Math.ceil(wait / 1000)} s; then trying again (${attempt + 1} of ${RETRIES_429})`);
      await pause(wait);
    }

    const { result, draft, wait } = answer;
    const at = `[${index + 1}/${missing.length}] ${job.leadId} (${job.language})`;
    const key = keyOf(job);
    const old = drafts.get(key);
    if (result.ok && result.source === "ai") {
      const entry = { leadId: job.leadId, language: job.language, ...result.draft, requestHash: requestOf(job), model: name, date: new Date(now()).toISOString().slice(0, 10) };
      if (redo && old) {
        // The old draft goes to the side file before the file changes. The first old draft is the one kept: the one the reviewer read.
        records.set(key, { leadId: job.leadId, language: job.language, before: records.get(key)?.before ?? draftOf(old) });
        keepRecords();
        drafts.set(key, { ...entry, provider, reviewed: false, redone: requestOf(job) });
        replaced.add(key);
      } else drafts.set(key, entry);
      write(`${JSON.stringify(sorted(drafts.values()), null, 2)}\n`);
      added++;
      log(`${at}: accepted${redo ? " (replaces the old draft; not shown in the demo until read)" : ""}`);
    } else if (!result.ok && result.error.kind === "rejected" && draft) {
      const reasons = checkDraft(draft, job.input);
      rejected++;
      results.set(key, `rejected: ${reasons.join(" ")}`);
      log(`${at}: rejected${redo ? ". The old draft stays" : ""}`);
      log(printed(job, draft, reasons));
      if (redo && old) {
        records.set(key, { leadId: job.leadId, language: job.language, before: records.get(key)?.before ?? draftOf(old), refused: { draft, reasons, model: name, requestHash: requestOf(job) } });
        keepRecords();
        drafts.set(key, { ...old, redone: requestOf(job), ...(redoRefused ? { redoneRefused: requestOf(job) } : {}) }); // marked: the same run started again does not ask for it twice
        refusedNew.set(key, reasons.join(" "));
        write(`${JSON.stringify(sorted(drafts.values()), null, 2)}\n`);
      }
    } else {
      const kind = result.ok ? "ai_off" : result.error.kind;
      unanswered++;
      results.set(keyOf(job), `no answer (${kind})`);
      log(`${at}: no answer (${kind})`);
      if (kind === "not_set_up") stopped = "The AI service is not set up: check the key and the model name in your local settings file.";
      if (refusedForMoney) stopped = `OpenRouter refused the request for money (HTTP 402, no credits left, or 403, the key's limit is spent). No further call was made. Check the credits and the key's limit on openrouter.ai, then run the same command again: ${notAgain}.`;
      if (kind === "rate_limited") {
        const asked = wait > MAX_WAIT_MS ? `It asks to wait ${Math.ceil(wait / 60_000)} minutes. ` : "";
        stopped = `The AI service keeps refusing for now. ${asked}Run the same command again later: ${notAgain}.`;
      }
      if (stopped) break;
    }
  }

  // The table, the totals and every accepted draft in full, so that the whole can be pasted to the reviewer.
  log("\n| Lead | Language | Result |");
  log("| - | - | - |");
  const accepted: [DemoDraftJob, Draft][] = [];
  let notAsked = 0;
  for (const job of DEMO_DRAFT_JOBS) {
    const entry = drafts.get(keyOf(job));
    let outcome = results.get(keyOf(job));
    if (entry) {
      const reasons = checkDraft(draftOf(entry), job.input);
      const earlier = !missing.includes(job);
      if (replaced.has(keyOf(job))) {
        outcome = "replaced by the new draft (not shown in the demo until read)";
        accepted.push([job, draftOf(entry)]);
      } else if (refusedNew.has(keyOf(job))) {
        outcome = `new draft refused, the old draft stays${reasons.length ? " (today's checks reject it too: the demo shows the template)" : ""}: ${refusedNew.get(keyOf(job))}`;
      } else if (redo && redoneAlready.includes(job)) {
        outcome = "already redone with this request";
      } else if (redo) {
        outcome ??= "not asked in this run; the old draft is still in the file";
      } else if (reasons.length) outcome = `in the file, but today's checks reject it (delete the entry to ask again): ${reasons.join(" ")}`;
      else {
        outcome = earlier ? "accepted (from an earlier run)" : "accepted";
        accepted.push([job, draftOf(entry)]);
      }
    } else if (!outcome) {
      outcome = "not asked";
      notAsked++;
    }
    log(`| ${job.leadId.replace("|", ", ")} | ${job.language} | ${outcome.replace(DRAFT_MESSAGES.rejected, "").replaceAll("|", "/")} |`);
  }
  if (redo) log(`\nRedone in this run: replaced: ${replaced.size}, refused: ${refusedNew.size}. Already redone before: ${redoneAlready.length}. No answer: ${unanswered}. Not asked: ${missing.length - replaced.size - refusedNew.size - unanswered}. (Jobs with no entry in the file are not part of --redo-all.)`);
  else log(`\nAccepted: ${accepted.length} of ${DEMO_DRAFT_JOBS.length} (new in this run: ${added}). Rejected in this run: ${rejected}. No answer: ${unanswered}. Not asked: ${notAsked}.`);
  log(`Requests sent: ${calls}. Tokens counted: ${used}.`);
  if (paid) log(`Counted cost of this run: about ${usd(spentUsd)} (cap ${usd(capUsd)}; every token counted at the output price of $${PRICE_PER_MILLION.output.toFixed(2)} per million).`);
  log("The checks do not judge how good a draft is: read them.");
  failures.forEach(log);
  accepted.forEach(([job, draft]) => log(printed(job, draft, [])));
  if (stopped) log(`\nStopped early. ${stopped}`);
  return stopped ? 1 : 0;
}
