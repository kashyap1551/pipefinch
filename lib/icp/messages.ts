// DRAFT wording, see docs/WORDING.md.

/** What Pipefinch itself adds under the AI's notes. */
export const PROFILE_NOTES = {
  leftOut: "Left out, not on Pipefinch's lists",
  industry: "industry",
  country: "country",
  exclusion: "industry to leave out",
  openBuyer: "buyer without a role (levels:",
  none: "none",
} as const;

// Pipefinch's own answers when a customer profile cannot be suggested.
export const PROFILE_MESSAGES = {
  ai_off: "AI is switched off. Try one of the examples.",
  access: "Suggesting a profile from your own text needs the access code. Try one of the examples.",
  daily_cap: "Today's AI calls with the shared key are used up. Try one of the examples, or try again tomorrow.",
  bad_request: "Describe your business in 20 to 2,000 characters.",
  not_set_up: "The AI service is not set up on this server. Try one of the examples.",
  rate_limited: "The AI service is busy. Wait a minute, then try again.",
  bad_response: "The AI sent an answer we could not use. Try again.",
  unreachable: "The AI service could not be reached. Try again later.",
  unknown: "The profile suggestion failed. Try again later.",
} as const;

export type ProfileErrorKind = keyof typeof PROFILE_MESSAGES;
export type ProfileError = { kind: ProfileErrorKind; message: string };

export const profileError = (kind: ProfileErrorKind): ProfileError => ({ kind, message: PROFILE_MESSAGES[kind] });
