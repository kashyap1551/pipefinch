// DRAFT wording, see docs/WORDING.md.
import { ACCESS_WHERE } from "@/lib/access/where";

/** What Pipefinch itself adds under the AI's notes. */
export const PROFILE_NOTES = {
  leftOut: "Left out, not on Pipefinch's lists",
  industry: "industry",
  country: "country",
  exclusion: "industry to leave out",
  openBuyer: "buyer without a role (levels:",
  none: "none",
  /** Approved by the reviewer, 17 December 2026 (PF-100b): said when the words a size rests on count places (locations, stores), not people. {words} is that quote. */
  sizeOpen: "Company size left open: “{words}” counts places, not employees. Choose a size yourself.",
} as const;

// Pipefinch's own answers when a customer profile cannot be suggested.
export const PROFILE_MESSAGES = {
  ai_off: "AI is switched off. Try one of the examples.",
  access: `Suggesting a profile from your own text needs the access code. Try one of the examples. ${ACCESS_WHERE}`,
  daily_cap: "Today's AI calls with the shared key are used up. Try one of the examples, or try again tomorrow.",
  bad_request: "Describe your business in 20 to 2,000 characters.",
  not_set_up: "The AI service is not set up on this server. Try one of the examples.",
  rate_limited: "The AI service is busy. Wait a minute, then try again.",
  bad_response: "The AI sent an answer we could not use. Try again.",
  unreachable: "The AI service could not be reached. Try again later.",
  unknown: "The profile suggestion failed. Try again later.",
} as const;

/** DRAFT (PF-83): said under a proposed profile when the user gave a website. {n} is how many pages were read. */
export const SITE_NOTES = {
  read: "Pages of your website read, together with your description: {n}.",
  unreadable: "Your website could not be read, so this profile comes from your description only.",
  forbids: "Your website asks robots not to read it, so this profile comes from your description only.",
  empty: "Your website has too little text to read, so this profile comes from your description only.",
  off: "Reading websites is switched off here, so this profile comes from your description only.",
  address: "That does not look like a web address, so this profile comes from your description only.",
} as const;

/** What became of the website the user gave. Absent from an answer when none was given. */
export type SiteState = { state: "read"; pages: { url: string; kind: string }[] } | { state: "unread"; why: keyof Omit<typeof SITE_NOTES, "read"> };

export type ProfileErrorKind = keyof typeof PROFILE_MESSAGES;
export type ProfileError = { kind: ProfileErrorKind; message: string };

export const profileError = (kind: ProfileErrorKind): ProfileError => ({ kind, message: PROFILE_MESSAGES[kind] });
