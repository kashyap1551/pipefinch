import type { Lead } from "../leads/types";
import { MAX_SUBJECT } from "./draftCheck";
import { factValue, type Draft, type DraftField, type DraftReason, type Language } from "./draftTypes";
import { startedInRole, startedInRoleIn } from "./months";

// A first email made by CODE from the fields of the record, for when no AI is used. It says nothing about the seller: the line in
// [brackets] is for the user to write. DRAFT wording, see docs/WORDING.md. Pure; safe to load in the browser.
//
// PF-36: the first line gives the reason to write, as the AI's instructions do: where the lead is new in role, the month the job
// started; otherwise the job as the record states it. It replaces "I am writing to you because …" and "ich schreibe Ihnen, weil …".
// {title}, {company} and {month} are filled from the record; a word in curly brackets is never shown.

export const TEMPLATES = {
  en: {
    subject: "A question for",
    short: "A short question",
    greeting: "Hello",
    startedAs: "You started as {title} at {company} in {month}.",
    startedAt: "You started at {company} in {month}.",
    worksAs: "You work as {title} at {company}.",
    worksAt: "You work at {company}.",
    fromSite: "Your website says: “{quote}”",
    gap: "[Add one sentence about what you offer and why it matters for this job.]",
    ask: "Would a 15-minute call next week be useful?",
    closing: "Kind regards",
    sign: "[Your name]",
  },
  de: {
    subject: "Eine Frage zu",
    short: "Eine kurze Frage",
    greeting: "Guten Tag",
    startedAs: "Sie sind seit {month} als {title} bei {company} tätig.",
    startedAt: "Sie sind seit {month} bei {company} tätig.",
    worksAs: "Sie sind als {title} bei {company} tätig.",
    worksAt: "Sie sind bei {company} tätig.",
    fromSite: "Auf Ihrer Website steht: „{quote}“",
    gap: "[Ergänzen Sie einen Satz zu Ihrem Angebot und dazu, warum es für diese Aufgabe zählt.]",
    ask: "Passt Ihnen nächste Woche ein Gespräch von 15 Minuten?",
    closing: "Mit freundlichen Grüßen",
    sign: "[Ihr Name]",
  },
} as const;

/** The first line: the start in role when the lead is new in it, else the job. A name such as "… Inc." already ends the sentence. */
function reasonLine(t: (typeof TEMPLATES)[Language], title: string | null, company: string, month: string | null): string {
  const pattern = month ? (title ? t.startedAs : t.startedAt) : title ? t.worksAs : t.worksAt;
  const line = pattern.replace("{title}", title ?? "").replace("{company}", company).replace("{month}", month ?? "");
  return company.endsWith(".") && line.endsWith(`${company}.`) ? line.slice(0, -1) : line;
}

/**
 * `now` is the clock of "new in role" (lib/email/months.ts); a lead that already carries the fact (the draft request's copy) needs none.
 * PF-97: an English greeting uses the first name; with `reason` (found on the company's website) the first line is the company's own words.
 */
export function templateDraft(lead: Lead, language: Language, now: Date = new Date(), reason?: DraftReason): Draft {
  const t = TEMPLATES[language];
  const { fullName, firstName, lastName, jobTitle } = lead.person;
  const byFirstName = language === "en" && Boolean(firstName) && Boolean(lastName);
  const callThem = byFirstName ? firstName! : fullName;
  const company = lead.company.name;
  const fact = lead.person.startedInRole ?? startedInRole(lead, now);
  const month = fact ? startedInRoleIn(fact, language) : null;
  const subject = `${t.subject} ${company}`;
  // With a reason the first line is the company's own words, so the job and the start in role are not used.
  const used: DraftField[] = [byFirstName ? "person.firstName" : "person.fullName", ...(jobTitle && !reason ? (["person.jobTitle"] as const) : []), ...(fact && !reason ? (["person.startedInRole"] as const) : []), "company.name"];
  // The record's own fact is written in English ("October 2026"): factsUsed holds it exactly as it stands in the record.
  const facts = fact ? { ...lead, person: { ...lead.person, startedInRole: fact } } : lead;
  return {
    subject: subject.length > MAX_SUBJECT ? t.short : subject,
    body: [`${t.greeting} ${callThem},`, reason ? t.fromSite.replace("{quote}", reason.quote.replace(/\s+/g, " ").trim()) : reasonLine(t, jobTitle, company, month), t.gap, t.ask, `${t.closing}\n${t.sign}`].join("\n\n"),
    factsUsed: used.map((fieldPath) => ({ fieldPath, value: factValue(facts, fieldPath) ?? "" })),
  };
}
