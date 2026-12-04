import { readFileSync } from "node:fs";
import { join } from "node:path";
import { withoutTitle } from "../icp/instructions";

// The instruction text of the email draft: one file the owner reads and approves; its body is sent as it is, its title line is not.
// A test pins both hashes. A changed text needs the owner's approval again (docs/WORDING.md). next.config.ts makes sure the file ships with the route.

export const EMAIL_INSTRUCTIONS_FILE = "docs/wording/EMAIL-INSTRUCTIONS.md";

export const readEmailInstructions = (): string => withoutTitle(readFileSync(join(process.cwd(), "docs", "wording", "EMAIL-INSTRUCTIONS.md"), "utf8"));
