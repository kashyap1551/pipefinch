import { readFileSync } from "node:fs";
import { join } from "node:path";
import { INDUSTRIES } from "../leads/vocab";

// The instruction text lives in ONE file, which the owner reads and approves (docs/WORDING.md). Its body is sent as it is, with
// our industry names put where it asks for them; its title line, which is for the reader, is not sent. A test pins both hashes.
// next.config.ts makes sure the file ships with the route that reads it.

export const INSTRUCTIONS_FILE = "docs/wording/ICP-INSTRUCTIONS.md";
export const INDUSTRIES_PLACEHOLDER = "{INDUSTRY_LIST}";

export const withoutTitle = (text: string) => text.replace(/^# [^\n]*\n(\r?\n)*/, "");

/** The only place the list is put in: every name of lib/leads/vocab.ts as written, in the list's own order, separated by semicolons (some names hold a comma). */
export function withIndustryList(text: string): string {
  const parts = text.split(INDUSTRIES_PLACEHOLDER);
  // A text without the place would send no list, and nobody would notice.
  if (parts.length !== 2) throw new Error(`The instruction text needs ${INDUSTRIES_PLACEHOLDER} exactly once`);
  return parts.join(INDUSTRIES.join("; "));
}

/** PF-83: added after the instructions, only when pages of the user's own website are sent. Its own file, so the pinned text above is untouched. */
export const SITE_NOTE_FILE = "docs/wording/ICP-SITE-NOTE.md";
export const readSiteInstructions = (): string => withoutTitle(readFileSync(join(process.cwd(), "docs", "wording", "ICP-SITE-NOTE.md"), "utf8")).trim();

export const readInstructions = (): string => withIndustryList(withoutTitle(readFileSync(join(process.cwd(), "docs", "wording", "ICP-INSTRUCTIONS.md"), "utf8")));
