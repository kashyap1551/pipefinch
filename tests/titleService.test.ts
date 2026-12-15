import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { UI } from "@/app/wording";
import { plainReason } from "@/app/results/plainReason";
import type { Caps } from "@/lib/limits/caps";
import { memoryUsageStore } from "@/lib/limits/memoryStore";
import { JOB_LEVELS, JOB_ROLES } from "@/lib/leads/vocab";
import { AI_STEPS } from "@/lib/ai/models";
import { approveTitles } from "@/lib/ranking/titleApprove";
import { addToTitleLog, logTitles, MAX_LOGGED_TITLES, readTitleLog, saveTitleLog, TITLE_LOG_KEY, titleLogFile } from "@/lib/ranking/titleLog";
import { readTitleInstructions, readTitlesWithAi, buildTitlesPrompt, type TitleDeps, type TitlesResult } from "@/lib/ranking/titleService";
import { listReading } from "@/lib/ranking/titleRules";
import { findLeads, type SearchDeps } from "@/lib/search/service";
import { exampleIcp, fixture } from "./helpers";

// PF-84: the AI step that reads job titles the word list cannot read, with saved answers. No network, no AI. Titles here are invented.

const answer = (body: object) => ({ content: [{ type: "text", text: JSON.stringify(body) }], finishReason: { unified: "stop", raw: "stop" }, usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } }, warnings: [] });
const ON = { dataEnabled: true, aiEnabled: true, ownKeysEnabled: false };

function deps(body: object, change: Partial<TitleDeps> = {}) {
  const model = new MockLanguageModelV4({ doGenerate: async () => answer(body) as never });
  const built = vi.fn(() => model);
  const base: TitleDeps = { switches: ON, model: built, instructions: () => "INVENTED INSTRUCTIONS", ownerAccess: true, takeCall: async () => true };
  return { model, built, deps: { ...base, ...change } };
}

describe("the AI step for job titles", () => {
  it("asks once for all the titles, and sends nothing but the titles and our instructions", async () => {
    const { model, deps: d } = deps({ titles: [{ title: "Growth Hacker", role: "marketing", level: "cannot tell" }, { title: "Head of Revenue Excellence", role: "sales", level: "director" }] });
    const result = await readTitlesWithAi(["Growth Hacker", "Head of Revenue Excellence"], d);
    expect(model.doGenerateCalls).toHaveLength(1);
    const sent = JSON.stringify(model.doGenerateCalls[0].prompt);
    expect(sent).toContain(JSON.stringify(buildTitlesPrompt(["Growth Hacker", "Head of Revenue Excellence"])).slice(1, -1));
    expect(sent).toContain("INVENTED INSTRUCTIONS");
    expect(result).toMatchObject({ ok: true, asked: 2 });
    expect(result.ok && result.read).toEqual([
      { title: "Growth Hacker", role: "marketing", level: null },
      { title: "Head of Revenue Excellence", role: "sales", level: "director" },
    ]);
  });

  it("throws away an answer that is not on the lists, a role and a level apart, and a title nobody asked about", async () => {
    const { deps: d } = deps({
      titles: [
        { title: "Growth Hacker", role: "wizard", level: "manager" },
        { title: "Chief Happiness Officer", role: "sales", level: "god" },
        { title: "Never Asked", role: "sales", level: "vp" },
      ],
    });
    const result = await readTitlesWithAi(["Growth Hacker", "Chief Happiness Officer"], d);
    expect(result.ok && result.read).toEqual([
      { title: "Growth Hacker", role: null, level: "manager" },
      { title: "Chief Happiness Officer", role: "sales", level: null },
    ]);
  });

  it("asks about a title once, whatever the capitals and spaces", async () => {
    const { model, deps: d } = deps({ titles: [] });
    await readTitlesWithAi(["Growth Hacker", "growth  HACKER"], d);
    expect(JSON.stringify(model.doGenerateCalls[0].prompt).match(/Growth Hacker/gi)).toHaveLength(1);
  });

  it("makes no call, and builds no model, with AI off, without the owner's access code, with nothing to ask, or with no call left today", async () => {
    for (const change of [{ switches: { ...ON, aiEnabled: false } }, { ownerAccess: false }, { takeCall: async () => false }]) {
      const { model, built, deps: d } = deps({ titles: [] }, change);
      const result = await readTitlesWithAi(["Growth Hacker"], d);
      expect(result.ok).toBe(false);
      expect(model.doGenerateCalls).toHaveLength(0);
      if ("takeCall" in change) expect(built).toHaveBeenCalled(); // the model is built before the cap, as for the profile
      else expect(built).not.toHaveBeenCalled();
    }
    const none = deps({ titles: [] });
    expect(await readTitlesWithAi(["", "  "], none.deps)).toEqual({ ok: true, readings: new Map(), read: [], asked: 0 });
    expect(none.model.doGenerateCalls).toHaveLength(0);
  });

  it("fails without throwing when the model fails or answers in another shape", async () => {
    const report = vi.fn();
    const broken = new MockLanguageModelV4({ doGenerate: async () => Promise.reject(new Error("invented failure")) });
    expect(await readTitlesWithAi(["Growth Hacker"], { ...deps({}).deps, model: () => broken, report, maxRetries: 0 })).toEqual({ ok: false, why: "failed" });
    expect(report).toHaveBeenCalledTimes(1);
    expect(await readTitlesWithAi(["Growth Hacker"], { ...deps({ nonsense: true }).deps, maxRetries: 0 })).toEqual({ ok: false, why: "failed" });
  });

  it("is one of the AI steps, with the cheapest model", () => {
    expect(AI_STEPS.titles).toMatchObject({ model: "claude-haiku-5-5", openRouterModel: "anthropic/claude-haiku-5.5", promptVersion: "titles-1" });
  });
});

describe("the instruction text", () => {
  it("lists exactly the roles and the levels of our own lists", () => {
    const text = readTitleInstructions();
    const listed = (heading: string) => text.match(new RegExp(`The ${heading} is one of: ([a-z_, ]+)\\.`))?.[1].split(", ");
    expect(listed("role")).toEqual([...JOB_ROLES]);
    expect(listed("level")).toEqual([...JOB_LEVELS]);
    expect(text).toContain("cannot tell");
    expect(text).not.toMatch(/^# /m); // the title line, which is for the reader, is not sent
  });
});

// ---- In a search ----

const KEY = "invented-shared-key";
const caps = { pdl: 20, hunter: 5, ai: 20 } as Caps;
function searchBody() {
  const body = fixture("pdl/search-200.json") as { data: Record<string, unknown>[] };
  Object.assign(body.data[0], { job_title: "growth hacker", job_title_role: null, job_title_levels: [] });
  delete body.data[0].job_title_role;
  delete body.data[0].job_title_levels;
  return body;
}
function search(change: Partial<SearchDeps> = {}): SearchDeps {
  return { switches: ON, ownerAccess: true, ourKey: KEY, caps, usage: memoryUsageStore(), fetcher: vi.fn(async () => ({ status: 200, body: searchBody() })), now: () => new Date("2026-12-03T10:00:00Z"), ...change };
}
const icp = exampleIcp({ buyers: [{ role: "marketing", levels: [] }] });

describe("a search with job titles the list cannot read", () => {
  it("asks about them once, ranks with what the AI read, and says so in the reason", async () => {
    const readTitles = vi.fn(async (titles: string[]): Promise<TitlesResult> => ({
      ok: true,
      readings: new Map([[titles[0].toLowerCase(), { role: "marketing" as const, level: null }]]),
      read: titles.map((title) => ({ title, role: "marketing" as const, level: null })),
      asked: titles.length,
    }));
    const result = await findLeads({ icp, size: 5 }, search({ readTitles }));
    expect(readTitles).toHaveBeenCalledTimes(1);
    expect(readTitles.mock.calls[0][0]).toContain("growth hacker");
    if (!result.ok) throw new Error("search failed");
    expect(result.titlesRead?.map((t) => t.title)).toContain("growth hacker");
    const hacker = result.ranked.find((r) => r.lead.person.jobTitle === "growth hacker");
    const role = hacker?.reasons.find((r) => r.criterion === "role");
    expect(role).toMatchObject({ outcome: "met", inferred: true, byAi: true });
    expect(plainReason(role!)).toContain(UI.roleByAi);
  });

  it("does not ask for demo leads, nor without the function, and a failed or throwing call does not fail the search", async () => {
    const never = vi.fn(async (): Promise<TitlesResult> => ({ ok: false, why: "failed" }));
    await findLeads({ icp, size: 5 }, search({ switches: { dataEnabled: false, aiEnabled: true, ownKeysEnabled: false }, readTitles: never }));
    expect(never).not.toHaveBeenCalled();

    const without = await findLeads({ icp, size: 5 }, search());
    expect(without.ok && without.titlesRead).toBeUndefined();

    const failed = await findLeads({ icp, size: 5 }, search({ readTitles: never }));
    expect(failed).toMatchObject({ ok: true, mode: "live" });
    expect(failed.ok && failed.titlesRead).toBeUndefined();

    const throwing = await findLeads({ icp, size: 5 }, search({ readTitles: async () => Promise.reject(new Error("invented")) }));
    expect(throwing).toMatchObject({ ok: true, mode: "live" });
    const hacker = throwing.ok && throwing.ranked.find((r) => r.lead.person.jobTitle === "growth hacker");
    expect(hacker && hacker.reasons.find((r) => r.criterion === "role")?.outcome).toBe("no evidence");
  });
});

// ---- The review file ----

describe("the job titles kept for review", () => {
  const store = () => {
    const kept = new Map<string, string>();
    return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k), key: (i: number) => [...kept.keys()][i] ?? null, get length() { return kept.size; } };
  };

  it("keeps each title once, only where the AI named something, none approved yet", () => {
    const log = addToTitleLog([], [
      { title: "Growth Hacker", role: "marketing", level: null },
      { title: "growth  hacker", role: "marketing", level: null },
      { title: "Chief of Staff", role: null, level: null },
    ]);
    expect(log).toEqual([{ title: "Growth Hacker", role: "marketing", level: null, approved: false }]);
  });

  it("is kept in the browser under a key that 'Delete everything' removes, and is at most the longest list", () => {
    const storage = store();
    logTitles(storage, [{ title: "Growth Hacker", role: "marketing", level: null }]);
    expect(TITLE_LOG_KEY.startsWith("pipefinch.")).toBe(true);
    expect(readTitleLog(storage)).toHaveLength(1);
    const many = Array.from({ length: MAX_LOGGED_TITLES + 20 }, (_, i) => ({ title: `Odd Title ${i}`, role: "sales" as const, level: null }));
    saveTitleLog(storage, addToTitleLog([], many));
    expect(readTitleLog(storage)).toHaveLength(MAX_LOGGED_TITLES);
    expect(saveTitleLog(storage, [])).toBe(true);
    expect(storage.getItem(TITLE_LOG_KEY)).toBeNull();
  });

  it("reads nothing from a damaged entry, and never throws when the browser refuses", () => {
    const storage = store();
    storage.setItem(TITLE_LOG_KEY, JSON.stringify([{ title: "x", role: "wizard", level: null, approved: false }]));
    expect(readTitleLog(storage)).toEqual([]);
    storage.setItem(TITLE_LOG_KEY, "{not json");
    expect(readTitleLog(storage)).toEqual([]);
    expect(() => logTitles(null, [{ title: "Growth Hacker", role: "marketing", level: null }])).not.toThrow();
  });

  it("is a file whose entries say approved: false, for the owner to change", () => {
    const file = JSON.parse(titleLogFile(addToTitleLog([], [{ title: "Growth Hacker", role: "marketing", level: null }])));
    expect(file).toEqual([{ title: "Growth Hacker", role: "marketing", level: null, approved: false }]);
  });
});

describe("adding the owner's approved readings to the word list", () => {
  const file = (entries: object[]) => JSON.stringify(entries);

  it("adds only entries marked approved, checked again against our lists", () => {
    const result = approveTitles(
      file([
        { title: "Growth Hacker", role: "marketing", level: null, approved: true },
        { title: "Head of Revenue Excellence", role: "sales", level: "director", approved: false },
        { title: "Wizard of Sales", role: "wizard", level: null, approved: true },
        { title: "Chief of Staff", role: null, level: null, approved: true },
      ]),
      [],
    );
    expect(result.added).toEqual([{ title: "Growth Hacker", role: "marketing", level: null }]);
    expect(result.skipped.map((s) => [s.title, s.why])).toEqual([
      ["Head of Revenue Excellence", "not approved"],
      ["Wizard of Sales", "not valid"],
      ["Chief of Staff", "says nothing"],
    ]);
  });

  it("does not add one twice, nor one the hand-written word list already reads in full", () => {
    const first = approveTitles(file([{ title: "Growth Hacker", role: "marketing", level: null, approved: true }]), []);
    const again = approveTitles(file([{ title: "growth hacker", role: "marketing", level: null, approved: true }, { title: "Head of Sales", role: "sales", level: "director", approved: true }]), first.next);
    expect(again.added).toEqual([]);
    expect(again.skipped.map((s) => s.why)).toEqual(["already approved", "word list reads it"]);
  });

  it("keeps only the part the word list reads nothing for", () => {
    const result = approveTitles(file([{ title: "Head of Revenue Excellence", role: "sales", level: "director", approved: true }]), []);
    expect(listReading("Head of Revenue Excellence", []).levelRead).toBe(true);
    expect(result.added).toEqual([{ title: "Head of Revenue Excellence", role: "sales", level: null }]);
  });

  it("then lets the word list read the whole title, without the AI", () => {
    const { next } = approveTitles(file([{ title: "Growth Hacker", role: "marketing", level: null, approved: true }]), []);
    expect(listReading("Growth Hacker", next)).toMatchObject({ role: "marketing", roleRead: true });
    expect(listReading("Growth Hacker", [])).toMatchObject({ roleRead: false });
  });

  it("refuses a file that is not a list, and leaves what is there as it is", () => {
    expect(approveTitles("nonsense", []).error).toBeTruthy();
    expect(approveTitles("{}", []).error).toBeTruthy();
  });
});
