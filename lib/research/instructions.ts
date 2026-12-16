import { readFileSync } from "node:fs";
import { join } from "node:path";
import { withoutTitle } from "../icp/instructions";

// The two instruction texts of the research: files the owner reads and approves (DRAFT until then, docs/WORDING.md). Their body is
// sent as it is, their title line is not. next.config.ts makes sure they ship with the route.

export type ResearchStep = "research" | "brief";

/** PF-88: the instruction text of the meaning check. Approved by the reviewer on 16 December 2026 (PF-93). */
export const readMeaningInstructions = (): string => withoutTitle(readFileSync(join(process.cwd(), "docs", "wording", "MEANING-INSTRUCTIONS.md"), "utf8")).trim();

export const readResearchInstructions = (step: ResearchStep): string =>
  withoutTitle(
    step === "research"
      ? readFileSync(join(process.cwd(), "docs", "wording", "RESEARCH-INSTRUCTIONS.md"), "utf8")
      : readFileSync(join(process.cwd(), "docs", "wording", "BRIEF-INSTRUCTIONS.md"), "utf8"),
  );
