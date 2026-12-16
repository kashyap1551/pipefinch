// DRAFT wording, see docs/WORDING.md.

/** Why our checks reject a draft. Followed by the thing found, where there is one. */
export const DRAFT_REASONS = {
  empty: "It has no subject or no text.",
  long: "Its text is longer than 120 words.",
  subject: "Its subject is longer than 100 characters.",
  subjectCase: "Its subject has no capital letter.",
  noGreeting: "It does not start with a greeting.",
  reasonUnused: "It does not use the reason found on the company’s website.",
  partMissing: "It leaves out a part of the email",
  noClosing:"It does not end with a closing phrase such as “Kind regards” or “Mit freundlichen Grüßen”.",
  fact: "It lists a fact that is not what the record says",
  company: "It names a company that is not in the record or your description",
  title: "It names a job title that is not in the record or your description",
  city: "It names a city that is not in the record or your description",
  country: "It names a country that is not in the record or your description",
  industry: "It names an industry that is not in the record or your description",
  name: "It uses a name that is not in the record or your description",
  number: "It states a number that is not in the record or your description",
  banned: "It uses a phrase Pipefinch does not allow",
  targeting: "It tells the person whom you sell to",
  startNotListed: "It names the month the person started in the role, but does not list it among the facts it used.",
  link: "It contains a link, a web address or an email address.",
  address: "It guesses a form of address, which the record does not state",
  claim: "It claims something about your offer that your description does not say",
  english: "It uses an English word where German has a common one",
  informal: "The German text says “du”. It must use the formal “Sie”.",
  noSie: "The German text never uses the formal “Sie”.",
} as const;

/** Pipefinch's own answers when no draft can be given. */
export const DRAFT_MESSAGES = {
  rejected: "The AI's draft was rejected and is not shown.",
  bad_request: "The draft request was not understood. Confirm a profile and try again.",
  needs_description: "A draft by AI needs your business description of 20 to 2,000 characters. Add it on Find leads, or use the template below.",
  daily_cap: "Today's AI calls with the shared key are used up. Use the template, or try again tomorrow.",
  not_set_up: "The AI service is not set up on this server. Use the template below.",
  rate_limited: "The AI service is busy. Wait a minute, then try again.",
  bad_response: "The AI sent an answer we could not use. Try again.",
  unreachable: "The AI service could not be reached. Try again later.",
  unknown: "The email draft failed. Try again later.",
} as const;

/** What to do next, said by the draft panel after a rejection's reasons (PF-79). The scripts read the reasons out of the message, so it is not part of it. */
export const DRAFT_NEXT = {
  rejected: "Use the template below, or draft again.",
} as const;

export type DraftErrorKind = keyof typeof DRAFT_MESSAGES;
export type DraftError = { kind: DraftErrorKind; message: string };

export const draftError = (kind: DraftErrorKind): DraftError => ({ kind, message: DRAFT_MESSAGES[kind] });
