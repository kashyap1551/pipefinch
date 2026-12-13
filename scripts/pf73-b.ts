import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createBudget } from "../lib/ai/budget";
import { DEMO_SITES } from "../lib/demo/researchSites";
import { EXAMPLES } from "../lib/demo/examples";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { BUDGET_USD, PARTS, runDraftsPart, runProfilePart, runResearchPart, type Part, type ResearchList } from "../lib/eval/pf73";

// PF-73 Phase B. Real, paid calls; they stop before the spend passes $2, counted over every run.
//   npm run pf73:b -- --dry                      the research part on the saved demo pages and answers; no call, no cost
//   PF73_B_GO=yes npm run pf73:b -- research     only after the owner's "go PF-73-B"; reads private/pf73-b/companies.json
// The profile and draft steps are eval runs, so they also need the owner's own switches, which the owner alone sets
// (.claude/settings.json keeps Claude Code from setting them):
//   PF73_B_GO=yes ICP_EVAL_GO=yes EMAIL_EVAL_GO=yes npm run pf73:b -- evals      (profile, then drafts)
// Everything it writes goes to private/ (never committed): real companies' pages may name real people.

const FOLDER = "private/pf73-b";
const SPEND = `${FOLDER}/spend.json`;
const COMPANIES = `${FOLDER}/companies.json`;

async function main() {
  const argv = process.argv.slice(2);
  // Read before any settings file is loaded, so a file can never give a go.
  const { PF73_B_GO: go, ICP_EVAL_GO, EMAIL_EVAL_GO } = process.env;
  const log = (line: string) => console.log(line);

  if (argv.includes("--dry")) {
    const hosts = Object.keys(DEMO_SITES);
    const list: ResearchList = {
      offer: EXAMPLES[0].description,
      companies: hosts.map((domain) => {
        const { company } = EXAMPLE_LEADS.US.find((l) => l.company.domain === domain)!;
        return { name: company.name, domain, jobTitle: "Director of Operations", industry: company.industry ?? undefined, sizeRange: company.sizeRange ?? undefined, hqCountry: company.hqCountry ?? undefined, role: "operations", levels: ["director"] };
      }),
    };
    log("Saved pages and answers only (invented). No call was made.");
    process.exitCode = (await runResearchPart({ env: {}, budget: createBudget(0), log, list, folder: `${FOLDER}-dry`, dry: true })) === 0 ? 0 : 1;
    return;
  }

  const part = argv[0] as Part;
  if (!PARTS.includes(part)) {
    log(`No call was made. Name one part: ${PARTS.join(", ")} (or --dry).`);
    process.exitCode = 1;
    return;
  }
  if (go !== "yes") {
    log("No call was made. A real run needs PF73_B_GO=yes, set only after the owner typed “go PF-73-B”.");
    process.exitCode = 1;
    return;
  }
  if (part === "research" && !existsSync(COMPANIES)) {
    log(`No call was made. First write ${COMPANIES}: {"offer": "…", "companies": [{"name": "…", "domain": "…", "jobTitle": "…"}]}`);
    process.exitCode = 1;
    return;
  }
  // Only a real run with the go needs the keys: then the owner's local settings are loaded, as `npm run dev` would.
  const settings = ".env.local";
  if (existsSync(settings)) process.loadEnvFile(settings);

  mkdirSync(FOLDER, { recursive: true });
  const before = existsSync(SPEND) ? Number(JSON.parse(readFileSync(SPEND, "utf8")).spentUsd) : 0;
  // A damaged count must not read as nothing spent.
  const budget = createBudget(BUDGET_USD, Number.isFinite(before) ? before : BUDGET_USD, (spentUsd) => writeFileSync(SPEND, JSON.stringify({ spentUsd })));

  // The evals' switches as they stood on the command line, whatever a file says.
  const env = { ...process.env, ICP_EVAL_GO, EMAIL_EVAL_GO };
  if (part === "profile" || part === "evals") await runProfilePart(env, budget, log);
  if (part === "drafts" || part === "evals") await runDraftsPart(env, budget, log);
  if (part === "research") await runResearchPart({ env: process.env, budget, log, list: JSON.parse(readFileSync(COMPANIES, "utf8")) as ResearchList, folder: `${FOLDER}/briefs` });
  log(`\nSpent on PF-73 Phase B so far: $${budget.spentUsd().toFixed(4)} of $${BUDGET_USD.toFixed(2)} (list prices).`);
}

void main();
