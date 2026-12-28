// DRAFT wording: every sentence here is listed in docs/WORDING.md and waits for the owner's approval.
// Pipefinch's own answers. What a provider's errors say is in lib/providers/messages.ts.

import { ACCESS_WHERE } from "@/lib/access/where";

export const APP_MESSAGES = {
  search_bad_request: "The search request was not understood. Check the profile and try again.",
  search_too_many: "A real search asks for 1 to 5 leads. Ask for fewer and try again.",
  search_cap: "The daily search limit of the shared key does not cover this search. Ask for fewer leads or try again tomorrow.",
  search_not_set_up: "The shared lead database key is not set up. Try an example, or rank your own list.",
  wrong_access_code: `That access code is not right. Check it and type it again. ${ACCESS_WHERE}`,
  too_many_tries: `Too many wrong codes. Try again in 15 minutes. ${ACCESS_WHERE}`,
  // DRAFT (PF-106)
  too_many_requests: "Too many requests from your connection. Wait a minute, then try again.",
  search_used_up: "This month's free real leads are used up. Try an example, or rank your own list.",
  email_used_up: "This month's free email lookups are used up. You can still draft and export without an address.",
  own_keys_off: "Using your own key is switched off here.",
  email_bad_request: "The email request was not understood. Pick one lead and try again.",
  email_cap: "Today's email lookups with the shared key are used up. Try again tomorrow.",
  email_not_set_up: "The shared email service key is not set up. You can still draft and export without an address.",
  email_data_off: "Email lookup is switched off in this demo. You can still draft and export without an address.",
  email_needs_access: `Email lookup needs the access code. Type it in the “Access code” box. ${ACCESS_WHERE}`,
  lookup_needs_two_names: "No email lookup for this lead: it needs a first and a last name. A full name is split only when it is exactly two words. Pick another lead, or add the address yourself after export.",
  lookup_needs_domain: "No email lookup for this lead: the company's web address is missing. Pick another lead, or add the address yourself after export.",
} as const;
