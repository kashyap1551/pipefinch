import type { Lead } from "../leads/types";
import { MAX_SUBJECT } from "./draftCheck";
import { factValue, type Draft, type DraftField, type Language } from "./draftTypes";

// A first email made by CODE from the fields of the record, for when no AI is used. It says nothing about the seller: the line in
// [brackets] is for the user to write. DRAFT wording, see docs/WORDING.md. Pure; safe to load in the browser.

export const TEMPLATES = {
  en: {
    subject: "A question for",
    short: "A short question",
    greeting: "Hello",
    why: "I am writing to you because you work",
    as: "as",
    at: "at",
    end: ".",
    gap: "[Add one sentence about what you offer and why it matters for this job.]",
    ask: "Would a 15-minute call next week be useful?",
    closing: "Kind regards",
    sign: "[Your name]",
  },
  de: {
    subject: "Eine Frage zu",
    short: "Eine kurze Frage",
    greeting: "Guten Tag",
    why: "ich schreibe Ihnen, weil Sie",
    as: "als",
    at: "bei",
    end: " tätig sind.",
    gap: "[Ergänzen Sie einen Satz zu Ihrem Angebot und dazu, warum es für diese Aufgabe zählt.]",
    ask: "Passt Ihnen nächste Woche ein Gespräch von 15 Minuten?",
    closing: "Mit freundlichen Grüßen",
    sign: "[Ihr Name]",
  },
} as const;

export function templateDraft(lead: Lead, language: Language): Draft {
  const t = TEMPLATES[language];
  const { fullName, jobTitle } = lead.person;
  const company = lead.company.name;
  const job = jobTitle ? `${t.as} ${jobTitle} ${t.at}` : t.at;
  const subject = `${t.subject} ${company}`;
  // A name such as "… Inc." already ends the sentence.
  const end = company.endsWith(".") && t.end === "." ? "" : t.end;
  const used: DraftField[] = ["person.fullName", ...(jobTitle ? (["person.jobTitle"] as const) : []), "company.name"];
  return {
    subject: subject.length > MAX_SUBJECT ? t.short : subject,
    body: [`${t.greeting} ${fullName},`, `${t.why} ${job} ${company}${end}`, t.gap, t.ask, `${t.closing}\n${t.sign}`].join("\n\n"),
    factsUsed: used.map((fieldPath) => ({ fieldPath, value: factValue(lead, fieldPath) ?? "" })),
  };
}
