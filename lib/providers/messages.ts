// DRAFT wording: every sentence here is listed in docs/WORDING.md and waits for the owner's approval.
// The provider's own error text is never shown: it can repeat a key or a person's details.

export const PROVIDER_MESSAGES = {
  pdl: {
    bad_request: "The lead database did not accept this search. Change the profile and try again.",
    auth: "The lead database did not accept the key. Try an example, or rank your own list.",
    out_of_credits: "The lead database account has no credits left. Try an example, or rank your own list.",
    no_match: "No people matched this profile. Try wider filters.",
    rate_limited: "Too many searches in a short time. Wait a minute, then try again.",
    server: "The lead database has a problem on its side. Try again later.",
    unreachable: "The lead database could not be reached. Try again later.",
    bad_response: "The lead database sent an answer we could not read. Try again later.",
    unknown: "The search failed for a reason we do not recognise. Try again later.",
  },
  hunter: {
    bad_request: "The email service did not accept these details. Check the name and company domain.",
    auth: "The email service did not accept the key. You can still draft and export without an address.",
    out_of_credits: "The email service account has reached its usage limit. You can still draft and export without an address.",
    no_match: "No work email was found for this person. Check the company's website, or pick another lead.",
    rate_limited: "Too many email lookups in a short time. Wait a moment, then try again.",
    legal_block: "This person has asked the email service not to process their data. Do not contact them using this tool.",
    pending: "The email check is still running. Try again shortly.",
    try_later: "The email could not be checked just now. Try again later.",
    server: "The email service has a problem on its side. Try again later.",
    unreachable: "The email service could not be reached. Try again later.",
    bad_response: "The email service sent an answer we could not read. Try again later.",
    unknown: "The email lookup failed for a reason we do not recognise. Try again later.",
  },
} as const;
