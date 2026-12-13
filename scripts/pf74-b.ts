import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createBudget } from "../lib/ai/budget";
import { runResearchPart, type ResearchList } from "../lib/eval/pf73";

// PF-74 Phase B. Real, paid calls: the research of PF-73 again, on the same three companies and the same offer, so the briefs can
// be compared. It stops before the spend passes $0.50, counted over every run.
//   PF74_B_GO=yes npm run pf74:b     only after the owner's "go PF-74-B"
// Reads private/pf73-b/companies.json; writes to private/pf74-b/ (never committed). PF-73's briefs are left as they are.

const LIMIT_USD = 0.5;
const COMPANIES = "private/pf73-b/companies.json";
const DOMAINS = ["teamviewer.com", "pipedrive.com", "typeform.com"];
const FOLDER = "private/pf74-b";
const SPEND = `${FOLDER}/spend.json`;

async function main() {
  const log = (line: string) => console.log(line);
  // Read before any settings file is loaded, so a file can never give a go.
  if (process.env.PF74_B_GO !== "yes") {
    log("No call was made. A real run needs PF74_B_GO=yes, set only after the owner typed “go PF-74-B”.");
    process.exitCode = 1;
    return;
  }
  if (!existsSync(COMPANIES)) {
    log(`No call was made. ${COMPANIES} is missing.`);
    process.exitCode = 1;
    return;
  }
  const given = JSON.parse(readFileSync(COMPANIES, "utf8")) as ResearchList;
  const list: ResearchList = { ...given, companies: given.companies.filter((c) => DOMAINS.includes(c.domain)) };

  // Only a real run with the go needs the key: then the owner's local settings are loaded, as `npm run dev` would.
  const settings = ".env.local";
  if (existsSync(settings)) process.loadEnvFile(settings);

  mkdirSync(FOLDER, { recursive: true });
  const before = existsSync(SPEND) ? Number(JSON.parse(readFileSync(SPEND, "utf8")).spentUsd) : 0;
  // A damaged count must not read as nothing spent.
  const budget = createBudget(LIMIT_USD, Number.isFinite(before) ? before : LIMIT_USD, (spentUsd) => writeFileSync(SPEND, JSON.stringify({ spentUsd })));
  process.exitCode = (await runResearchPart({ env: process.env, budget, log, list, folder: `${FOLDER}/briefs`, limitUsd: LIMIT_USD })) === 0 ? 0 : 1;
  log(`\nSpent on PF-74 Phase B so far: $${budget.spentUsd().toFixed(4)} of $${LIMIT_USD.toFixed(2)} (list prices).`);
}

void main();
