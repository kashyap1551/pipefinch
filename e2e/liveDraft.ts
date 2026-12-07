import { readFileSync } from "node:fs";
import { buildDraft } from "../lib/email/draftParts";
import type { Draft } from "../lib/email/draftTypes";

/** A saved, invented model answer in parts (fixtures/groq), as the app builds the draft from it. Used by the code holder's browser test. */
export function savedDraftForE2e(): Draft {
  const saved = JSON.parse(readFileSync("fixtures/groq/email-good-en.json", "utf8")) as { content: { text: string }[] };
  return buildDraft(JSON.parse(saved.content[0].text));
}
