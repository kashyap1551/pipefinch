import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { EXAMPLE_IDS, EXAMPLES, type ExampleId } from "@/lib/demo/examples";
import { preparedDraft, preparedSchema } from "@/lib/demo/prepared";
import { PREPARED_DRAFTS } from "@/lib/demo/preparedSource";
import { checkDraft } from "@/lib/email/draftCheck";
import { DRAFT_REASONS } from "@/lib/email/draftMessages";
import type { Draft, DraftInput, Language } from "@/lib/email/draftTypes";
import { bakeryCase, warehouseCase } from "@/lib/eval/emailCases";
import { emailRequestHash } from "@/lib/eval/emailRun";
import { leadKey } from "@/lib/workspace/store";
import { beforePf36 } from "./helpers";
import { draftOf, FLAW, nameOf, NO, READ_AGAIN_FLAW, READ_AGAIN_SEND, redoRefusedRun, redoRun, REFUSED_AGAIN, SEND } from "./helpersRead";
import { jobOf, runDraft, runDrafts } from "./helpersRun";

// PF-18: better draft checks, tried on the drafts of the owner's run of 2026-12-05, and the reviewer's read of those drafts.
// Everything is offline and about invented leads.

const FILE = "lib/demo/preparedDrafts.json";
const REVIEW = "docs/quality/demo-drafts-review-2026-12-05.md";
const MODEL = "openai/gpt-oss-120b";

const claim = (found: string) => `${DRAFT_REASONS.claim}: “${found}”.`;
const number = (found: string) => `${DRAFT_REASONS.number}: “${found}”.`;
const NO_GREETING = "It does not start with a greeting.";

/** What today's checks say against a draft of the run, with the inputs it was asked with. */
function judged(name: string, language: Language, change: Partial<DraftInput> = {}, draft?: Draft): string[] {
  const run = runDraft(name, language);
  // PF-36: the checks of PF-18 only; part E below says what the later checks make of these drafts.
  return beforePf36(checkDraft(draft ?? run.draft, { ...jobOf(run.leadId, language).input, ...change }));
}

/** What the demo shows per example (part F). PF-43 had US 5, UK 3, IN 3, SE 5, DE 3 English and 4 German = 23. PF-44, after the reviewer's read of the `--redo-refused` run: US 6, UK 5, IN 4, SE 5, DE 5 English and 4 German = 29. */
const SHOWN_PF44: Partial<Record<ExampleId, Record<Language, number>>> = { US: { en: 6, de: 0 }, UK: { en: 5, de: 0 }, IN: { en: 4, de: 0 }, SE: { en: 5, de: 0 }, DE: { en: 5, de: 4 } };

const warehouseEn = warehouseCase("en"); // its description says neither "for" nor whom it sells to
const bakeryDe = bakeryCase("de"); // described in English: "We sell a tablet till app … to independent cafés, …"

const english = (line: string, greeting = "Hello Jane Sample,"): Draft => ({ subject: "A short question", body: `${greeting}\n\n${line}\n\nWould a 15-minute call next week be useful?\n\nKind regards`, factsUsed: [] });
const german = (line: string, greeting = "Guten Tag Max Muster,"): Draft => ({ subject: "Eine kurze Frage", body: `${greeting}\n\n${line}\n\nHaben Sie nächste Woche 15 Minuten für ein Gespräch?\n\nMit freundlichen Grüßen`, factsUsed: [] });
const claimsIn = (draft: Draft, input: DraftInput, sellerDescription = input.sellerDescription) => checkDraft(draft, { ...input, sellerDescription }).filter((r) => r.startsWith(DRAFT_REASONS.claim));

describe("B1: 'designed for' and 'built for' where the description says whom the offer is for", () => {
  it("lets Alex Sample's English draft pass", () => {
    expect(runDraft("Alex Sample", "en").reason).toBe(`${claim("designed for")}`);
    expect(judged("Alex Sample", "en")).toEqual([]);
  });

  // The round file names the word "for"; no demo description has it. The owner decided in chat, 2026-12-05: "sell … to" counts too.
  it("is needed, because the demo's descriptions say 'sell … to' and never 'for'", () => {
    for (const { description, id } of EXAMPLES) {
      expect(description, id).not.toMatch(/\bfor\b/i);
      expect(description, id).toMatch(/\bsell\b[^!?]*\bto\b/i);
    }
  });

  it("lets Jonas Muster's English draft pass with its 'built for'", () => {
    expect(judged("Jonas Muster", "en")).toEqual([]);
  });

  const offer = english("our offer is designed for your halls.");

  it.each([
    "We make lighting for large halls.",
    "For large halls: lighting.",
    "We sell lighting to warehouses.",
    "Our firm sells lighting to warehouses.",
    "We sell 2.5 tonne scales to warehouses.",
    "Wir bauen Beleuchtung für Lagerhallen.",
    "Wir verkaufen Beleuchtung an Lagerhallen.",
    "Die Firma verkauft Beleuchtung an Lagerhallen.",
  ])("is no claim where the description reads %j", (description) => {
    expect(claimsIn(offer, warehouseEn, description)).toEqual([]);
    expect(claimsIn(english("our offer is built for your halls."), warehouseEn, description)).toEqual([]);
  });

  it.each([
    "We make lighting.",
    "We sell lighting.",
    "We sell lighting. We talk to warehouses.",
    "We tell warehouses to save energy.",
    "Our platform shows energy bills.",
    "Wir verkaufen Beleuchtung. Rufen Sie an.",
    "Wir sprechen Lagerhallen an.",
  ])("stays a claim where the description reads %j", (description) => {
    expect(claimsIn(offer, warehouseEn, description)).toEqual([claim("designed for")]);
  });

  it("frees no other claim word", () => {
    for (const word of ["made for", "specifically", "tailored", "purpose-built"]) expect(claimsIn(english(`our offer, ${word}, is here.`), warehouseEn, "We sell lighting for halls to warehouses.")).toEqual([claim(word)]);
  });

  // The German twin on the list, "konzipiert": free after "für" (or "for", or a German "verkaufen … an"), as the round words it. An
  // English "sell … to" frees only the two English phrases the owner was asked about.
  it("treats 'konzipiert' the same in a German draft", () => {
    const made = german("Unser Angebot ist für Sie konzipiert.");
    expect(claimsIn(made, bakeryDe, "Wir bauen Kassen für Bäckereien.")).toEqual([]);
    expect(claimsIn(made, bakeryDe, "Wir verkaufen Kassen an Bäckereien.")).toEqual([]);
    expect(claimsIn(made, bakeryDe, "Wir bauen Kassen.")).toEqual([claim("konzipiert")]);
    expect(claimsIn(made, bakeryDe)).toEqual([claim("konzipiert")]);
  });
});

describe("B2: the claims that got through", () => {
  it.each(["Johan Exempel", "Nils Exempel"])("rejects %s's English draft for 'integrate'", (name) => {
    expect(judged(name, "en")).toEqual([claim("integrate")]);
  });

  it.each(["Priya Test", "Neha Example"])("rejects %s's English draft for 'automates'", (name) => {
    expect(judged(name, "en")).toEqual([claim("automates")]);
  });

  it.each(["integrate", "integrates", "integrating", "integrated", "integration", "automate", "automates", "automating", "automated", "automatically"])("rejects the English %j", (word) => {
    expect(claimsIn(english(`our offer is ${word} for you.`), warehouseEn)).toEqual([claim(word)]);
  });

  it.each(["integrieren", "integriere", "integrierst", "integrierbar", "integrierbare", "integrierende", "integriertes", "automatisch", "automatischen"])("rejects the German %j", (word) => {
    expect(claimsIn(german(`Unser Angebot ist ${word} für Sie.`), bakeryDe)).toEqual([claim(word)]);
  });

  it.each([
    ["We automate invoices.", "automates"],
    ["Our app integrates with tills.", "integrate"],
    ["We are integrating tills.", "integrating"],
    ["Wir integrieren Kassen.", "integrieren"],
  ])("allows it where the description reads %j", (description, word) => {
    expect(claimsIn(english(`our offer can ${word} things.`), warehouseEn, description)).toEqual([]);
  });

  // "automation" names an industry on our list; the stems of the round file are the verb and adverb forms.
  it.each(["automation", "Automatisierung", "disintegrate"])("says nothing of %j", (word) => {
    expect(claimsIn(english(`our offer is ${word} for you.`), warehouseEn)).toEqual([]);
  });
});

describe("B3: a greeting in the first line", () => {
  it.each(["Emma Beispiel", "Sarah Beispiel"])("rejects %s's German draft, which has none", (name) => {
    expect(judged(name, "de")).toEqual([NO_GREETING]);
  });

  it("words the new reason", () => {
    expect(DRAFT_REASONS.noGreeting).toBe(NO_GREETING);
  });

  it.each(["Hi Jane,", "Hello Jane,", "Dear Jane Sample,", "Good morning Jane,", "Good afternoon Jane,", "hi Jane,", "Good morning Jane,"])("takes the English %j", (greeting) => {
    expect(checkDraft(english("We help.", greeting), warehouseEn)).toEqual([]);
  });

  it.each(["Jane,", "Jane Sample,", "Hey Jane,", "History matters.", "Guten Tag Jane Sample,", "We would say hi."])("wants one, and not %j, in English", (greeting) => {
    expect(checkDraft(english("We help.", greeting), warehouseEn)).toContain(NO_GREETING);
  });

  it.each(["Guten Tag Max Muster,", "Guten Tag Max Muster,", "Hallo Max Muster,", "Sehr geehrte Damen und Herren,", "Sehr geehrter Max Muster,", "Liebe Damen und Herren,", "Lieber Max Muster,"])(
    "takes the German %j",
    (greeting) => {
      expect(checkDraft(german("Wir helfen Ihnen.", greeting), bakeryDe)).toEqual([]);
    },
  );

  it.each(["Max Muster,", "Hi Max Muster,", "Moin Max Muster,", "Liebevoll gemacht.", "Dear Max Muster,"])("wants one, and not %j, in German", (greeting) => {
    expect(checkDraft(german("Wir helfen Ihnen.", greeting), bakeryDe)).toContain(NO_GREETING);
  });

  it("looks at the first line only", () => {
    expect(checkDraft(english("Hello again.", "Jane,"), warehouseEn)).toEqual([NO_GREETING]);
  });
});

describe("B4: thousands written with a space or a dot", () => {
  const max = runDraft("Max Muster", "de");
  const written = max.draft.body.match(/5\s000/u)![0];
  const withNumber = (text: string): Draft => ({ ...max.draft, body: max.draft.body.replace(written, text) });

  it("lets Max Muster's German draft pass", () => {
    expect(judged("Max Muster", "de")).toEqual([]);
  });

  it.each([
    ["a space", "5 000"],
    ["a no-break space", "5 000"],
    ["a narrow no-break space", "5 000"],
    ["a dot", "5.000"],
    ["a comma", "5,000"],
    ["nothing", "5000"],
  ])("reads 5000 written with %s", (_, text) => {
    expect(judged("Max Muster", "de", {}, withNumber(text))).toEqual([]);
  });

  it("still rejects it where the description does not say 5,000", () => {
    const description = jobOf(max.leadId, "de").input.sellerDescription.replace("5,000", "900");
    expect(judged("Max Muster", "de", { sellerDescription: description })).toEqual([number(written)]);
  });

  it("names a wrong number whole", () => {
    expect(judged("Max Muster", "de", {}, withNumber("9 000"))).toEqual([number("9 000")]);
  });

  it("reads the description's own way of writing it", () => {
    expect(checkDraft(english("we serve 5,000 halls."), { ...warehouseEn, sellerDescription: "We light 5 000 halls." })).toEqual([]);
  });

  it("joins only groups of three digits", () => {
    expect(checkDraft(english("since 2024 100 halls."), warehouseEn)).toEqual([number("2024"), number("100")]);
  });
});

describe("C: all 48 drafts of the run under today's checks", () => {
  const REJECTED_NOW: Record<string, string[]> = {
    "Casey Demo en": [claim("integrated")],
    "Priya Test en": [claim("automates")],
    "Neha Example en": [claim("automates")],
    "Nils Exempel en": [claim("integrate")],
    "Johan Exempel en": [claim("integrate")],
    "Leon Muster de": [claim("integriert")],
    "Sarah Beispiel de": [NO_GREETING],
    "Emma Beispiel de": [NO_GREETING],
  };

  it("holds 48 drafts, 28 accepted and 20 rejected at the time", () => {
    const run = runDrafts();
    expect(run).toHaveLength(48);
    expect(new Set(run.map((r) => `${r.leadId} ${r.language}`)).size).toBe(48);
    expect(run.filter((r) => r.accepted)).toHaveLength(28);
  });

  it("rejects eight of them now, each for these reasons", () => {
    const now = Object.fromEntries(
      runDrafts().flatMap((r) => {
        const reasons = beforePf36(checkDraft(r.draft, jobOf(r.leadId, r.language).input));
        return reasons.length ? [[`${r.leadId.split("|")[0]} ${r.language}`, reasons]] : [];
      }),
    );
    expect(now).toEqual(REJECTED_NOW);
  });
});

// The reviewer's read of all 48 drafts, as the round file PF-18 lists it. By the person's name: each demo lead has its own.
const KEPT: Record<Language, readonly string[]> = {
  en: [
    "Alex Sample", "Taylor Example", "Morgan Test", "Jamie Sample", "Riley Example", "Drew Sample", "Avery Test", "Jordan Example", "Sam Sample", "Charlie Test", "Ellis Example", "Frankie Sample", "Rowan Test",
    "Riya Sample", "Vikram Sample", "Anika Sample", "Rohan Test", "Lars Exempel", "Astrid Test", "Karin Sample", "Sofia Test", "Erik Demo", "Max Muster", "Lena Beispiel", "Tom Muster", "Paula Beispiel", "Jonas Muster", "Leon Muster", "Emma Beispiel",
  ],
  de: ["Max Muster", "Lena Beispiel", "Tom Muster", "Paula Beispiel"],
};
const LEFT_OUT: Record<Language, readonly string[]> = {
  en: ["Casey Demo", "Harper Demo", "Kit Example", "Arjun Example", "Priya Test", "Neha Example", "Karan Demo", "Nils Exempel", "Johan Exempel", "Linnea Sample", "Sarah Beispiel"],
  de: ["Jonas Muster", "Sarah Beispiel", "Leon Muster", "Emma Beispiel"],
};
const listed = (list: Record<Language, readonly string[]>) => (["en", "de"] as const).flatMap((language) => list[language].map((name) => runDraft(name, language)));
const key = (d: { leadId: string; language: string }) => `${d.leadId}\n${d.language}`;

describe("D: the reviewer's read", () => {
  const file = () => preparedSchema.parse(JSON.parse(readFileSync(FILE, "utf8")));

  it("covers all 48 drafts: 33 kept, 15 left out", () => {
    expect(listed(KEPT)).toHaveLength(33);
    expect(listed(LEFT_OUT)).toHaveLength(15);
    expect(new Set([...listed(KEPT), ...listed(LEFT_OUT)].map(key)).size).toBe(48);
  });

  // PF-36: the reviewer read these under the checks of PF-18. The checks of PF-36 refuse 16 of the 33 (part E); the demo shows those with the template.
  it("keeps only drafts that pass the checks of PF-18", () => {
    for (const r of listed(KEPT)) expect(beforePf36(checkDraft(r.draft, jobOf(r.leadId, r.language).input)), `${r.leadId} ${r.language}`).toEqual([]);
  });

  // The label says "read by an AI reviewer before publishing": the file may hold nothing the reviewer has not kept. A new run of
  // the generator adds unread drafts, and this fails until they are read and listed here.
  it("is exactly what the file holds", () => {
    expect(file().map(key).sort()).toEqual(listed(KEPT).map(key).sort());
  });

  it("holds each draft letter for letter as the run printed it, with its request, model and day", () => {
    // PF-42: a draft that `--redo-all` wrote carries its `provider` and is not a draft of the run of 2026-12-05; part F holds it to its own run.
    // Every other entry is held to the run of 2026-12-05.
    for (const entry of file().filter((e) => e.provider === undefined)) {
      const run = runDrafts().find((r) => key(r) === key(entry))!;
      expect({ subject: entry.subject, body: entry.body, factsUsed: entry.factsUsed }, key(entry)).toEqual(run.draft);
      // PF-36: the file's hash is that of the request the run answered, on 2026-12-05. The request has changed since (rules 17 to 19 in
      // the instructions, a new field in the answer format), so today's request hash differs for every one of them. The drafts stay,
      // shown only where today's checks pass, until the owner's next `npm run demo:drafts` replaces them.
      expect(entry.requestHash, key(entry)).toMatch(/^[0-9a-f]{10}$/);
      expect(entry.requestHash, key(entry)).not.toBe(emailRequestHash(MODEL, [jobOf(entry.leadId, entry.language).input]));
      expect([entry.model, entry.date]).toEqual([MODEL, "2026-12-05"]);
    }
  });

  it("shows this many per example, and the template for every other demo lead", () => {
    const shown: Partial<Record<ExampleId, Record<Language, number>>> = {};
    for (const id of EXAMPLE_IDS) {
      const { description } = EXAMPLES.find((e) => e.id === id)!;
      const count = (language: Language) => EXAMPLE_LEADS[id].filter((lead) => preparedDraft(lead, language, description, PREPARED_DRAFTS)).length;
      shown[id] = { en: count("en"), de: count("de") };
    }
    // PF-36: was { US 7, UK 6, IN 4, SE 5, DE 7 and 4 }. The new checks refuse 16 of the 33: the demo shows the template for those (part E).
    // PF-37: the closing-phrase check refuses one more, Max Muster's English draft: DE English was 7, now 6 (17 of the 33 now fall back).
    // PF-43: the 23 new drafts the reviewer read on 2026-12-07 are shown (part F says which); the other 10 show the template.
    // PF-44: the 6 new drafts of the `--redo-refused` run are read and shown too: 29 of the 33; the 4 refused again show the template.
    expect(shown).toEqual(SHOWN_PF44);
    const left = new Set(listed(LEFT_OUT).map(key));
    for (const id of EXAMPLE_IDS) {
      for (const lead of EXAMPLE_LEADS[id]) {
        for (const language of ["en", "de"] as const) {
          if (left.has(key({ leadId: leadKey(lead), language }))) expect(preparedDraft(lead, language, EXAMPLES.find((e) => e.id === id)!.description, PREPARED_DRAFTS)).toBeNull();
        }
      }
    }
  });

  it("is written down with a line for every draft, and a reason for each left out", () => {
    const review = readFileSync(REVIEW, "utf8");
    for (const r of listed(KEPT)) expect(review).toContain(`| ${r.leadId.replace("|", ", ")} | ${r.language} | kept |`);
    for (const r of listed(LEFT_OUT)) expect(review).toMatch(new RegExp(`\\| ${r.leadId.replace("|", ", ").replace(/\./g, "\\.")} \\| ${r.language} \\| left out \\| \\S[^|]+\\|`));
  });
});

// PF-36 (docs/quality/EMAIL-2-PLAN.md, section 4): what the two new checks make of the 33 kept drafts. The numbers of the plan were taken with
// no AI before the checks were used; these are the same numbers, now from checkDraft itself.
describe("E: the checks of PF-36 on the 33 kept drafts", () => {
  const filler = (found: string) => `${DRAFT_REASONS.banned}: “${found}”.`;
  const targeting = (found: string) => `${DRAFT_REASONS.targeting}: “${found}”.`;

  const REFUSED: Record<string, string[]> = {
    "Alex Sample en": [filler("reaching out"), filler("aligns with the responsibilities")],
    "Astrid Test en": [filler("reaching out")],
    "Avery Test en": [filler("reaching out")],
    "Drew Sample en": [filler("reaching out")],
    "Erik Demo en": [filler("reaching out")],
    "Jamie Sample en": [filler("reaching out")],
    "Karin Sample en": [filler("reaching out")],
    "Morgan Test en": [filler("reaching out")],
    "Riya Sample en": [filler("reaching out")],
    "Rohan Test en": [filler("reaching out")],
    "Sofia Test en": [filler("reaching out")],
    "Vikram Sample en": [filler("reaching out")],
    "Frankie Sample en": [targeting("201"), targeting("500")],
    "Riley Example en": [targeting("501"), targeting("1000")],
    "Lena Beispiel de": [targeting("201"), targeting("500")],
    "Max Muster de": [targeting("richtet sich an"), targeting("200"), targeting("5 000")],
  };

  // PF-37: the missing closing phrase is a third check, counted on its own below; the PF-36 numbers leave it out.
  const refusedNow = (closing = false) =>
    Object.fromEntries(
      listed(KEPT).flatMap((r) => {
        const reasons = checkDraft(r.draft, jobOf(r.leadId, r.language).input).filter((reason) => closing || reason !== DRAFT_REASONS.noClosing);
        return reasons.length ? [[`${r.leadId.split("|")[0]} ${r.language}`, reasons]] : [];
      }),
    );

  it("refuses 16 of the 33, each for these reasons: 12 for a filler opening and 4 for the targeting sentence", () => {
    expect(refusedNow()).toEqual(REFUSED);
    expect(Object.keys(REFUSED)).toHaveLength(16);
    expect(Object.values(REFUSED).filter((r) => r[0].startsWith(DRAFT_REASONS.banned))).toHaveLength(12);
    expect(Object.values(REFUSED).filter((r) => r[0].startsWith(DRAFT_REASONS.targeting))).toHaveLength(4);
  });

  // PF-37: two of the 33 end with no closing phrase ("Thank you." and nothing). Alex Sample's draft was refused already; Max Muster's English
  // draft was not, so 17 of the 33 now fall back to the template, not 16.
  it("refuses two of the 33 for ending with no closing phrase, one of them one that nothing else refused", () => {
    const closing = Object.entries(refusedNow(true)).filter(([, reasons]) => reasons.includes(DRAFT_REASONS.noClosing));
    expect(closing.map(([name]) => name)).toEqual(["Alex Sample en", "Max Muster en"]);
    expect(refusedNow(true)["Max Muster en"]).toEqual([DRAFT_REASONS.noClosing]);
    expect(Object.keys(refusedNow(true))).toHaveLength(17);
  });

  // PF-43: "shows the 16 others as before, and the template for the 17" held while the file held the 33 drafts of 2026-12-05. The file now
  // holds the new drafts of 2026-12-07: what the demo shows is counted in part F. (PF-44: the draft of 2026-12-05 below is the run's,
  // read from docs/quality/, and no longer in the file: Frankie Sample's was replaced by the `--redo-refused` run.)
  it("still refuses Frankie Sample's English draft of the run of 2026-12-05, as it did", () => {
    expect(refusedNow(true)["Frankie Sample en"]).toEqual(REFUSED["Frankie Sample en"]);
  });
});

// PF-43: the owner's run of `npm run demo:drafts -- --redo-all` on 2026-12-07, and the reviewer's reading of it (docs/DECISIONS.md).
// PF-44: the owner's run of `--redo-refused` the same day replaced 6 of the 10 drafts that were not shown; the 4 others were refused again.
describe("F: the reviewer's read of the new drafts, 2026-12-07", () => {
  const file = () => preparedSchema.parse(JSON.parse(readFileSync(FILE, "utf8")));
  const byName = (name: string) => file().find((e) => nameOf(e) === name)!;
  const input = (name: string) => jobOf(byName(name).leadId, byName(name).language).input;
  const shown = (name: string) => {
    const entry = byName(name);
    const { id, description } = EXAMPLES.find((e) => EXAMPLE_LEADS[e.id].some((l) => leadKey(l) === entry.leadId))!;
    return preparedDraft(EXAMPLE_LEADS[id].find((l) => leadKey(l) === entry.leadId)!, entry.language, description, PREPARED_DRAFTS) !== null;
  };
  const READ_AGAIN = [...READ_AGAIN_SEND, ...READ_AGAIN_FLAW];
  const textOf = (e: { subject: string; body: string; factsUsed: Draft["factsUsed"] }): Draft => ({ subject: e.subject, body: e.body, factsUsed: e.factsUsed });

  it("holds the new drafts letter for letter as the runs printed them, with the run's model, provider and day", () => {
    // The 32 of `--redo-all` (PF-43's fixture, kept as the reviewer read it), 6 of them replaced by the `--redo-refused` run (PF-44's
    // fixture), and Frankie Sample's, which only that run produced: 33 in all.
    const entries = file().filter((e) => e.provider !== undefined);
    expect(redoRefusedRun().map(nameOf).sort()).toEqual([...READ_AGAIN].sort());
    expect(entries.map(nameOf).sort()).toEqual([...redoRun().map(nameOf), "Frankie Sample en"].sort());
    for (const entry of entries) {
      const run = (redoRefusedRun().find((r) => nameOf(r) === nameOf(entry)) ?? redoRun().find((r) => nameOf(r) === nameOf(entry)))!;
      expect(textOf(entry), nameOf(entry)).toEqual(draftOf(run));
      expect([entry.model, entry.provider, entry.date], nameOf(entry)).toEqual(["anthropic/claude-haiku-5.5", "openrouter", "2026-12-07"]);
      expect(entry.requestHash, nameOf(entry)).toMatch(/^[0-9a-f]{10}$/);
      expect(entry.redone, nameOf(entry)).toMatch(/^[0-9a-f]{10}$/);
    }
  });

  it("holds no draft of the run of 2026-12-05 any more", () => {
    expect(file().filter((e) => e.provider === undefined)).toHaveLength(0);
  });

  it("marks the 23 of the first read and the 6 of the second as read, and the 4 refused again as not read", () => {
    for (const name of [...SEND, ...FLAW, ...READ_AGAIN]) expect(byName(name).reviewed, name).toBe(true);
    for (const name of REFUSED_AGAIN) expect(byName(name).reviewed, name).toBe(false);
  });

  it("marks the 4 refused again with the request that was asked, and the 6 replaced only by what they were", () => {
    for (const name of REFUSED_AGAIN) {
      expect(byName(name).redoneRefused, name).toBe(byName(name).redone);
      expect(byName(name).redoneRefused, name).toMatch(/^[0-9a-f]{10}$/);
    }
  });

  it("shows the 29 read drafts, and the template for the 4 refused again", () => {
    for (const name of [...SEND, ...FLAW, ...READ_AGAIN]) expect(shown(name), name).toBe(true);
    for (const name of REFUSED_AGAIN) expect(shown(name), name).toBe(false);
  });

  it("refuses the 9 'No' drafts of the first run by our own checks, not only by the mark: each for whom the seller sells to", () => {
    for (const name of NO) {
      const draft = draftOf(redoRun().find((r) => nameOf(r) === name)!);
      expect(checkDraft(draft, input(name)).some((r) => r.startsWith(DRAFT_REASONS.targeting)), name).toBe(true);
    }
  });

  it("refuses the 4 drafts that stay in the file by our own checks", () => {
    for (const name of REFUSED_AGAIN) {
      const reasons = checkDraft(textOf(byName(name)), input(name));
      expect(reasons.length, name).toBeGreaterThan(0);
    }
    // Three tell whom the seller sells to; Max Muster's names the lead's company size as a number (the reviewer's reading, DECISIONS PF-44).
    for (const name of ["Ellis Example en", "Emma Beispiel en", "Jamie Sample en"]) {
      expect(checkDraft(textOf(byName(name)), input(name)).some((r) => r.startsWith(DRAFT_REASONS.targeting)), name).toBe(true);
    }
  });

  it("passes the 6 new drafts under today's checks", () => {
    for (const name of READ_AGAIN) expect(checkDraft(textOf(byName(name)), input(name)), name).toEqual([]);
  });

  it("is written down with a line for every one of the 32, with the reading", () => {
    const review = readFileSync("docs/quality/demo-drafts-review-2026-12-07.md", "utf8");
    for (const [list, read] of [[SEND, "send as written"], [FLAW, "small flaw"], [NO, "no"]] as const) {
      for (const name of list) {
        const entry = byName(name);
        expect(review, name).toContain(`| ${entry.leadId.replace("|", ", ")} | ${entry.language} | ${read} |`);
      }
    }
  });

  it("is written down with a line for every one of the 6 of the second run, and for the 4 refused again", () => {
    const review = readFileSync("docs/quality/demo-drafts-review-2026-12-07.md", "utf8");
    const part = review.slice(review.indexOf("## The 10 drafts of the `--redo-refused` run"));
    expect(part.length).toBeLessThan(review.length);
    const line = (name: string, read: string) => `| ${byName(name).leadId.replace("|", ", ")} | ${byName(name).language} | ${read} |`;
    for (const name of READ_AGAIN_SEND) expect(part, name).toContain(line(name, "send as written"));
    for (const name of READ_AGAIN_FLAW) expect(part, name).toContain(line(name, "small flaw"));
    for (const name of REFUSED_AGAIN) expect(part, name).toContain(line(name, "refused again"));
  });

  it("counts what the demo shows: 29 drafts, 4 demo leads on the template", () => {
    expect(Object.values(SHOWN_PF44).reduce((sum, count) => sum + count!.en + count!.de, 0)).toBe(29);
    expect(file()).toHaveLength(33);
    expect(file().filter((e) => e.reviewed === true)).toHaveLength(29);
    expect(file().filter((e) => e.reviewed !== true).map(nameOf).sort()).toEqual([...REFUSED_AGAIN].sort());
  });
});
