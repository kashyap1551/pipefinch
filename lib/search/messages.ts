// DRAFT wording: every sentence here is listed in docs/WORDING.md and waits for the owner's approval.
// Pipefinch's own answers. What a provider's errors say is in lib/providers/messages.ts.

export const APP_MESSAGES = {
  search_bad_request: "The search request was not understood. Check the profile and try again.",
  search_cap: "The daily search limit of the shared key does not cover this search. Ask for fewer leads, try again tomorrow, or use your own key.",
  search_not_set_up: "The shared lead database key is not set up.",
  wrong_access_code: "That access code is not right.",
  email_bad_request: "The email request was not understood. Pick one lead and try again.",
  email_cap: "Today's email lookups with the shared key are used up. Try again tomorrow, or use your own key.",
  email_not_set_up: "The shared email service key is not set up.",
  email_data_off: "Email lookup is switched off in this demo.",
  email_needs_access: "Email lookup needs the access code or your own email service key.",
} as const;
