import { readFileSync } from "node:fs";
import { join } from "node:path";

// The instruction text lives in ONE file, which the owner reads and approves. Its body is sent as it is; its title line, which is
// for the reader, is not. A test pins both hashes. DRAFT until approved (docs/WORDING.md). next.config.ts makes sure the file
// ships with the route that reads it.

export const INSTRUCTIONS_FILE = "docs/wording/ICP-INSTRUCTIONS.md";

export const withoutTitle = (text: string) => text.replace(/^# [^\n]*\n(\r?\n)*/, "");

export const readInstructions = (): string => withoutTitle(readFileSync(join(process.cwd(), "docs", "wording", "ICP-INSTRUCTIONS.md"), "utf8"));
