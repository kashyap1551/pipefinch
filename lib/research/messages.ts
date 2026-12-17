// Approved (was DRAFT, PF-73), see docs/WORDING.md. Pipefinch's own answers when a research cannot be given.

import { ACCESS_WHERE } from "@/lib/access/where";

export const RESEARCH_MESSAGES = {
  ai_off: "Company research is switched off on this server. Nothing was sent to the AI. Read their website yourself before you call.",
  access: `Company research needs the access code. Nothing was sent to the AI. Type the code in the “Access code” box. ${ACCESS_WHERE}`,
  bad_request: "The research request was not understood. Open the lead again and try once more.",
  no_website: "This lead has no company website, so there is nothing to read. Nothing was sent to the AI. Look the company up yourself before you call.",
  site_unreadable: "The company's website could not be read. Nothing was sent to the AI. Try again later, or read it yourself.",
  site_forbids: "The company's website asks programs not to read it, so Pipefinch did not. Nothing was sent to the AI. Read it yourself before you call.",
  site_empty: "The website holds too little text to work with. Nothing was sent to the AI. Read it yourself before you call.",
  daily_cap: "Today's AI calls with the shared key are used up. Try again tomorrow.",
  not_set_up: "The AI service is not set up on this server, so nothing was sent to it. Read their website yourself for now.",
  rate_limited: "The AI service is busy. Wait a minute, then try again.",
  bad_response: "The AI sent an answer we could not use. Try again.",
  unreachable: "The AI service could not be reached. Try again later.",
  unknown: "The research did not work. Try again later.",
} as const;

export type ResearchErrorKind = keyof typeof RESEARCH_MESSAGES;
export type ResearchError = { kind: ResearchErrorKind; message: string };

export const researchError = (kind: ResearchErrorKind): ResearchError => ({ kind, message: RESEARCH_MESSAGES[kind] });
