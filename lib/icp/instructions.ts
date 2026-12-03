import { readFileSync } from "node:fs";
import { join } from "node:path";

// The instruction text lives in ONE file, which the owner reads and approves, and which is sent as it is. A test pins its hash.
// DRAFT until approved (docs/WORDING.md). next.config.ts makes sure the file ships with the route that reads it.

export const INSTRUCTIONS_FILE = "docs/wording/ICP-INSTRUCTIONS.md";

export const readInstructions = (): string => readFileSync(join(process.cwd(), "docs", "wording", "ICP-INSTRUCTIONS.md"), "utf8");
