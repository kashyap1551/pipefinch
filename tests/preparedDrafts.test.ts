import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DraftPanel } from "@/app/results/DraftPanel";
import { UI } from "@/app/wording";
import { EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { EXAMPLE_IDS, EXAMPLES, type ExampleId } from "@/lib/demo/examples";
import { DEMO_DRAFT_JOBS, draftOnPress, preparedDraft, preparedSchema, readPrepared, type PreparedDraft } from "@/lib/demo/prepared";
import { PREPARED_DRAFTS } from "@/lib/demo/preparedSource";
import { checkDraft } from "@/lib/email/draftCheck";
import { leadForDraft } from "@/lib/email/draftRequest";
import type { DraftAnswer, DraftView } from "@/lib/email/draftView";
import { templateDraft } from "@/lib/email/template";
import { formToIcp, proposalToForm } from "@/lib/icp/form";
import type { Lead } from "@/lib/leads/types";
import { emptyWorkspace, leadKey, parseWorkspace, saveDraft, saveRanking } from "@/lib/workspace/store";
import { beforePf36 } from "./helpers";

// Drafts the AI wrote in advance for the invented demo leads (PF-17). Everything here is offline: the network guard fails any call.

const WRITTEN = "lib/demo/preparedDrafts.json";
/** Hand-written, for the browser tests, while the file above is empty. No AI wrote them. */
const INVENTED = "fixtures/demo/preparedDrafts.json";

const parsed = (path: string) => JSON.parse(readFileSync(path, "utf8")) as unknown;
const invented = () => preparedSchema.parse(parsed(INVENTED));

const example = (id: ExampleId) => EXAMPLES.find((e) => e.id === id)!;
const leadNamed = (id: ExampleId, fullName: string) => EXAMPLE_LEADS[id].find((l) => l.person.fullName === fullName)!;
const jordan = leadNamed("UK", "Jordan Example");
const jonas = leadNamed("DE", "Jonas Muster");
const UK = example("UK").description;
const DE = example("DE").description;

describe("the drafts to prepare", () => {
  it("are 48: English for all 40 demo leads, German for the 8 of the German example", () => {
    expect(DEMO_DRAFT_JOBS).toHaveLength(48);
    const english = DEMO_DRAFT_JOBS.filter((j) => j.language === "en").map((j) => j.leadId);
    const german = DEMO_DRAFT_JOBS.filter((j) => j.language === "de").map((j) => j.leadId);
    expect(english).toEqual(EXAMPLE_IDS.flatMap((id) => EXAMPLE_LEADS[id].map(leadKey)));
    expect(new Set(english).size).toBe(40);
    expect(german).toEqual(EXAMPLE_LEADS.DE.map(leadKey));
  });

  it("each ask what the demo's own request would: the lead as the page sends it, with its example's profile and description", () => {
    for (const id of EXAMPLE_IDS) {
      const read = formToIcp(proposalToForm(example(id).proposal));
      for (const lead of EXAMPLE_LEADS[id]) {
        const job = DEMO_DRAFT_JOBS.find((j) => j.leadId === leadKey(lead) && j.language === "en")!;
        expect(job.input).toEqual({ lead: leadForDraft(lead), icp: read.ok && read.icp, sellerDescription: example(id).description, language: "en" });
      }
    }
  });
});

describe.each([WRITTEN, INVENTED])("%s", (path) => {
  const entries = () => preparedSchema.parse(parsed(path));

  it("has the file's shape: a list, sorted by lead and language, one entry for each", () => {
    const keys = entries().map((e) => `${e.leadId}\n${e.language}`);
    expect(keys).toEqual([...keys].sort());
    expect(new Set(keys).size).toBe(keys.length);
  });

  // PF-36: "today's checks" are now two checks more (a filler opening, a sentence on whom the seller sells to). The 33 kept drafts were
  // written and read before them: every one passes the checks as they stood (the file holds nothing else), and the 16 that the new ones
  // refuse are named in tests/demoDraftsReview.test.ts, part E. The demo shows those with the template.
  it("holds only drafts that were to be prepared, and every one passed the earlier checks with its lead's own inputs", () => {
    for (const entry of entries()) {
      const job = DEMO_DRAFT_JOBS.find((j) => j.leadId === entry.leadId && j.language === entry.language);
      expect(job, `${entry.leadId} (${entry.language})`).toBeDefined();
      expect(beforePf36(checkDraft({ subject: entry.subject, body: entry.body, factsUsed: entry.factsUsed }, job!.input)), `${entry.leadId} (${entry.language})`).toEqual([]);
    }
  });
});

describe("the shape", () => {
  const [entry] = parsed(INVENTED) as PreparedDraft[];

  it.each(["leadId", "language", "subject", "body", "factsUsed", "requestHash", "model", "date"])("needs %s", (field) => {
    expect(preparedSchema.safeParse([{ ...entry, [field]: undefined }]).success).toBe(false);
  });

  it("takes nothing more", () => {
    expect(preparedSchema.safeParse([{ ...entry, email: "jane.sample@example.com" }]).success).toBe(false);
  });

  it("a file that does not have it gives no draft at all", () => {
    expect(readPrepared({ not: "a list" })).toEqual([]);
    expect(readPrepared([{ leadId: "Jane Sample" }])).toEqual([]);
    expect(readPrepared(parsed(INVENTED))).toEqual(invented());
  });
});

describe("which draft is shown", () => {
  const stored = (lead: Lead, language: "en" | "de") => {
    const e = invented().find((x) => x.leadId === leadKey(lead) && x.language === language)!;
    return { subject: e.subject, body: e.body, factsUsed: e.factsUsed };
  };

  it("the prepared one, for a demo lead in the language it was written in", () => {
    expect(preparedDraft(jordan, "en", UK, invented())).toEqual(stored(jordan, "en"));
    expect(preparedDraft(jonas, "de", DE, invented())).toEqual(stored(jonas, "de"));
  });

  it("none for the other language, or for a lead without one", () => {
    expect(preparedDraft(jordan, "de", UK, invented())).toBeNull();
    expect(preparedDraft(jonas, "en", DE, invented())).toBeNull();
    expect(preparedDraft(leadNamed("UK", "Sam Sample"), "en", UK, invented())).toBeNull();
    expect(preparedDraft(jordan, "en", UK, [])).toBeNull();
  });

  it.each(["pdl", "hunter", "csv"] as const)("never for a real lead, even with the same name and company (source %s)", (source) => {
    expect(preparedDraft({ ...jordan, source }, "en", UK, invented())).toBeNull();
  });

  it("none for a lead that is not one of the demo leads", () => {
    const other: Lead = { ...jordan, company: { ...jordan.company, name: "Sample Other Ltd" } };
    expect(preparedDraft(other, "en", UK, invented())).toBeNull();
  });

  // The draft was written for the example's seller: under another business's description it would sell the wrong thing.
  it("none when the list's description is not the one the draft was written for", () => {
    expect(preparedDraft(jordan, "en", "We sell invented accounting software to food producers.", invented())).toBeNull();
    expect(preparedDraft(jordan, "en", DE, invented())).toBeNull();
    expect(preparedDraft(jordan, "en", "", invented())).toBeNull();
    expect(preparedDraft(jordan, "en", `  ${UK}\n`, invented())).not.toBeNull();
  });

  it("none that today's checks reject", () => {
    const worse = invented().map((e) => ({ ...e, body: `${e.body}\nWe have 900 customers.` }));
    expect(preparedDraft(jordan, "en", UK, worse)).toBeNull();
    const untrue = invented().map((e) => ({ ...e, factsUsed: [{ fieldPath: "person.jobTitle" as const, value: "Invented Title" }] }));
    expect(preparedDraft(jordan, "en", UK, untrue)).toBeNull();
  });

  it("none when the record is no longer what the draft says it is", () => {
    const moved: Lead = { ...jordan, person: { ...jordan.person, jobTitle: "Operations Manager" } };
    expect(preparedDraft(moved, "en", UK, invented())).toBeNull();
  });
});

describe("pressing 'Draft first email'", () => {
  const answer: DraftAnswer = { ok: true, source: "template", why: "ai_off", draft: templateDraft(leadForDraft(jordan), "de") };
  const press = (lead: Lead, language: "en" | "de", sellerDescription: string, prepared: PreparedDraft[], reply: DraftAnswer = answer) => {
    const ask = vi.fn(async () => reply);
    return { ask, shown: draftOnPress({ lead, language, sellerDescription, prepared }, ask) };
  };

  it("shows the prepared draft and asks the server nothing", async () => {
    const { ask, shown } = press(jordan, "en", UK, invented());
    const { view, afterError } = await shown;
    expect(ask).not.toHaveBeenCalled();
    expect(view.source).toBe("prepared");
    expect(view.draft.subject).toBe(invented().find((e) => e.language === "en")!.subject);
    expect(afterError).toBe(false);
  });

  it.each([
    ["no prepared draft", jordan, "en", []],
    ["the other language", jordan, "de", null],
    ["a lead that is not a demo lead", { ...jordan, source: "csv" }, "en", null],
  ] as const)("asks the server as before: %s", async (_, lead, language, prepared) => {
    const { ask, shown } = press(lead, language, UK, prepared ? [...prepared] : invented());
    expect(await shown).toEqual({ view: { source: "template", why: "ai_off", draft: answer.ok && answer.draft }, afterError: false });
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("after an error gives the template, and says so", async () => {
    const { shown } = press(jordan, "en", UK, [], { ok: false, error: { kind: "unreachable", message: "Invented." } });
    expect(await shown).toEqual({ view: { source: "template", problem: "Invented.", draft: templateDraft(jordan, "en") }, afterError: true });
  });
});

describe("the draft panel", () => {
  const draft = templateDraft(jordan, "en");
  const html = (shown: DraftView) => renderToStaticMarkup(createElement(DraftPanel, { name: "Jordan Example", shown: { ...shown, language: "en" } })).replaceAll("&#x27;", "'");

  it("labels a prepared draft, with the sentence to read it and the one that nothing is sent", () => {
    const out = html({ source: "prepared", draft });
    expect(out).toContain(`${UI.draftPrepared} ${UI.draftReadIt}`);
    expect(out).toContain(UI.consentNote);
    expect(out).not.toContain(UI.draftTemplate);
    expect(out).not.toContain(UI.draftAi);
  });

  it("uses the approved words for reading a draft, unchanged", () => {
    expect(UI.draftAi.endsWith(` ${UI.draftReadIt}`)).toBe(true);
    expect(UI.draftPrepared).toBe("Prepared in advance by AI for this invented lead, checked by code, and read by an AI reviewer before publishing. No AI was used just now.");
  });

  it("says, by the button, that a prepared draft is shown without sending anything", () => {
    expect(UI.draftNotice).toBe(
      "A draft prepared in advance for an invented lead is shown without sending anything. Otherwise this sends the lead's details and your description and buyers to Pipefinch's server, and to the AI service named on the privacy page if AI is on and your code is right.",
    );
  });

  it("labels the others as before", () => {
    expect(html({ source: "template", why: "ai_off", draft })).toContain(`${UI.draftTemplate} ${UI.draftAiOff}`);
    expect(html({ source: "ai", draft })).toContain(UI.draftAi);
    for (const shown of [html({ source: "template", draft }), html({ source: "ai", draft })]) expect(shown).not.toContain(UI.draftPrepared);
  });
});

describe("saving a prepared draft in the browser", () => {
  const read = formToIcp(proposalToForm(example("UK").proposal));
  if (!read.ok) throw new Error("the example should be complete");
  const now = new Date("2026-12-05T10:00:00Z");
  const started = saveRanking(emptyWorkspace(), { icp: read.icp, description: UK, source: "demo", ranked: [], excluded: [] }, now);
  const entry = { profileId: started.profiles[0].id, lead: jordan, language: "en" as const, draft: templateDraft(jordan, "en") };
  const kept = saveDraft(started, { ...entry, source: "prepared" }, now);

  it("keeps that it was prepared, also after reading it back", () => {
    expect(parseWorkspace(JSON.stringify(kept)).drafts.map((d) => d.source)).toEqual(["prepared"]);
  });

  it("is not replaced by the template shown after an error", () => {
    expect(saveDraft(kept, { ...entry, source: "template", afterError: true }, now)).toBe(kept);
  });
});

describe("which file a build shows", () => {
  const aliases = async (value?: string) => {
    if (value !== undefined) vi.stubEnv("PIPEFINCH_TEST_DRAFTS", value);
    vi.resetModules();
    return (await import("../next.config")).default.turbopack?.resolveAlias;
  };

  it("the written one", async () => {
    expect(PREPARED_DRAFTS).toEqual(readPrepared(parsed(WRITTEN)));
    for (const value of [undefined, "", "true", "1"]) expect(await aliases(value), String(value)).toEqual({});
  });

  it("the invented one only where a build asks for it", async () => {
    expect(await aliases("invented")).toEqual({ [`@/${WRITTEN}`]: `./${INVENTED}` });
    // The name that is replaced is the one the page's drafts are imported by.
    expect(readFileSync("lib/demo/preparedSource.ts", "utf8")).toContain(`from "@/${WRITTEN}"`);
  });

  it("only the browser test's server asks for it", () => {
    expect(readFileSync("playwright.config.ts", "utf8")).toContain('PIPEFINCH_TEST_DRAFTS: "invented"');
    for (const path of [".github/workflows/ci.yml", "package.json", "scripts/verify.ts"]) expect(readFileSync(path, "utf8"), path).not.toContain("PIPEFINCH_TEST_DRAFTS");
  });

  it("the invented drafts say that they are", () => {
    for (const entry of invented()) {
      expect(entry.model).toBe("invented-test-data");
      expect(`${entry.subject}\n${entry.body}`).toMatch(/invented test draft|erfundener Testentwurf/i);
    }
  });
});
