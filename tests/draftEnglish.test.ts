import { describe, expect, it } from "vitest";
import { checkDraft } from "@/lib/email/draftCheck";
import { DRAFT_REASONS } from "@/lib/email/draftMessages";
import type { Draft, DraftInput } from "@/lib/email/draftTypes";
import { ENGLISH_IN_GERMAN } from "@/lib/email/draftWords";
import { bakeryCase, SAVED_EMAILS, warehouseCase } from "@/lib/eval/emailCases";
import { templateDraft } from "@/lib/email/template";
import { fixture } from "./helpers";

// A German draft may not use an English word where German has a common one (PF-13). Our list, and not complete.
// "‑" below is U+2011, the non-breaking hyphen a model likes to write.

const de = bakeryCase("de"); // Max Muster, Geschäftsführer, Bäckerei Beispiel · seller: Kassenwerk, described in English
const en = warehouseCase("en");

const draft = (body: string, subject = "A short question"): Draft => ({ subject, body, factsUsed: [] });
const english = (line: string) => draft(`Hello Jane Sample,\n\n${line}\n\nWould a 15-minute call next week be useful?\n\nKind regards`);
const german = (line: string, subject = "Eine kurze Frage") => draft(`Guten Tag Max Muster,\n\n${line}\n\nHaben Sie nächste Woche 15 Minuten für ein Gespräch?\n\nMit freundlichen Grüßen`, subject);

const found = (word: string) => `${DRAFT_REASONS.english}: “${word}”.`;
const englishIn = (made: Draft, input: DraftInput) => checkDraft(made, input).filter((reason) => reason.startsWith(DRAFT_REASONS.english));

describe("the words of the round file PF-13", () => {
  // Written out again here: a word cannot drop off the list unseen.
  it("are the list", () => {
    expect(ENGLISH_IN_GERMAN.inside).toEqual(["retrofit", "sensing", "tracking", "feature", "workflow", "insight", "benefit", "challenge"]);
    expect(ENGLISH_IN_GERMAN.whole).toEqual(["call", "calls"]);
  });

  it("word the reason as the owner approved it", () => {
    expect(DRAFT_REASONS.english).toBe("It uses an English word where German has a common one");
  });
});

describe("an English word in a German draft", () => {
  it.each(["retrofit", "sensing", "tracking", "feature", "workflow", "insight", "benefit", "challenge", "call", "calls"])("rejects %j, with that one reason", (word) => {
    expect(checkDraft(german(`Das ist ein ${word} für Sie.`), de)).toEqual([found(word)]);
  });

  it.each([
    ["retrofitet", "retrofitet"],
    ["Retrofit", "Retrofit"],
    ["TRACKING", "TRACKING"],
    ["motion‑sensing", "motion-sensing"],
    ["motion-sensing", "motion-sensing"],
    ["Bestands‑Tracking", "Bestands-Tracking"],
    ["Bestandstracking", "Bestandstracking"],
    ["Trackinglösung", "Trackinglösung"],
    ["Kassenfeatures", "Kassenfeatures"],
    ["Workflow‑Hilfe", "Workflow-Hilfe"],
    ["Insights", "Insights"],
    ["Kundenbenefit", "Kundenbenefit"],
    ["Challenges", "Challenges"],
    ["Sales‑Call", "Sales-Call"],
    ["Call‐Termin", "Call-Termin"],
    ["Zoom‒Calls", "Zoom-Calls"],
    ["CALL", "CALL"],
  ])("finds %j inside a word, and names the word %j", (written, named) => {
    expect(checkDraft(german(`Das ist ein ${written} für Sie.`), de)).toEqual([found(named)]);
  });

  it("looks at the subject too", () => {
    expect(checkDraft(german("Wir helfen Ihnen.", "Kasse mit Bestands‑Tracking"), de)).toEqual([found("Bestands-Tracking")]);
  });

  it("gives one reason for each word found, and one for a word found twice", () => {
    expect(englishIn(german("Ein Feature und ein Workflow, noch ein Feature.", "Ein Feature"), de)).toEqual([found("Feature"), found("Workflow")]);
  });

  // T1's description says "stock tracking", in English. The point is the language of the draft.
  it("is not allowed by the seller's description", () => {
    expect(de.sellerDescription).toContain("tracking");
    expect(checkDraft(german("Wir bieten Ihnen Tracking."), de)).toEqual([found("Tracking")]);
    expect(checkDraft(german("Wir bieten Ihnen Tracking."), { ...de, sellerDescription: "Wir verkaufen Tracking an Bäckereien in Deutschland." })).toEqual([found("Tracking")]);
  });

  it.each(["Telefonat", "Bestandsverwaltung", "nachrüsten", "Bewegungsmelder", "Herausforderung", "Funktion", "Callcenter", "Rückruf", "Vorteil", "Ablauf"])("says nothing of %j", (word) => {
    expect(englishIn(german(`Das Wort ${word} ist für Sie.`), de)).toEqual([]);
  });

  it("does not join two sentences, or words around a dash, into one", () => {
    expect(englishIn(german("Wir sind für Sie da – Call – oder auch nicht."), de)).toEqual([found("Call")]);
  });
});

describe("an English draft", () => {
  it.each(["retrofit", "motion‑sensing", "tracking", "feature", "workflow", "insight", "benefit", "challenge", "call", "calls"])("is not checked for %j", (word) => {
    expect(englishIn(english(`our ${word} is for you.`), en)).toEqual([]);
  });
});

describe("the lead's own company name and job title in a German draft", () => {
  const input: DraftInput = {
    ...de,
    lead: { ...de.lead, person: { ...de.lead.person, jobTitle: "Call Center Insights Manager" }, company: { ...de.lead.company, name: "Sample Tracking Benefit GmbH" } },
  };

  it("may be written", () => {
    expect(checkDraft(german("Als Call Center Insights Manager bei Sample Tracking Benefit GmbH kennen Sie das."), input)).toEqual([]);
  });

  it("may be written with other hyphens and spaces than the record's", () => {
    const hyphened = { ...input, lead: { ...input.lead, company: { ...input.lead.company, name: "Muster-Tracking" } } };
    expect(englishIn(german("Wir schreiben an Muster‑Tracking."), hyphened)).toEqual([]);
  });

  it("do not allow the same word elsewhere", () => {
    expect(englishIn(german("Bei Sample Tracking Benefit GmbH hilft Ihnen unser Tracking."), input)).toEqual([found("Tracking")]);
  });

  it("may be written only as the record writes them", () => {
    expect(englishIn(german("Das Insights Thema kennen Sie."), input)).toEqual([found("Insights")]);
  });

  it("do not make the template made by code fail", () => {
    expect(checkDraft(templateDraft(input.lead, "de"), input)).toEqual([]);
  });
});

describe("the saved answers of fixtures/groq", () => {
  const saved = (name: string): Draft => JSON.parse((fixture(`groq/${name}.json`) as { content: { text: string }[] }).content[0].text);

  it.each(SAVED_EMAILS)("$file gets no claim and no English-word reason", ({ file, input }) => {
    expect(checkDraft(saved(file), input).filter((reason) => reason.startsWith(DRAFT_REASONS.claim) || reason.startsWith(DRAFT_REASONS.english))).toEqual([]);
  });
});
