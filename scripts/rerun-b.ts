import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createBudget } from "../lib/ai/budget";
import { runResearchPart, type ResearchList } from "../lib/eval/pf73";

// The Phase B of PF-74, PF-75 and PF-76. Real, paid calls: the research of PF-73 again, on the same three companies and the same offer,
// so the briefs can be compared. Each round stops before its own limit, counted over every run of that round.
//   PF74_B_GO=yes npm run pf74:b     only after the owner's "go PF-74-B"
//   PF75_B_GO=yes npm run pf75:b     only after the owner's "go PF-75-B"
//   PF76_B_GO=yes npm run pf76:b     only after the owner's "go PF-76-B"
// Reads private/pf73-b/companies.json; writes to private/<round>-b/ (never committed). Earlier rounds' briefs are left as they are.

const ROUNDS = { pf74: { name: "PF-74", goName: "PF74_B_GO", limitUsd: 0.5 }, pf75: { name: "PF-75", goName: "PF75_B_GO", limitUsd: 0.4 }, pf76: { name: "PF-76", goName: "PF76_B_GO", limitUsd: 0.35 } };
const COMPANIES = "private/pf73-b/companies.json";
const DOMAINS = ["teamviewer.com", "pipedrive.com", "typeform.com"];

async function main() {
  const log = (line: string) => console.log(line);
  const round = process.argv[2];
  if (round !== "pf74" && round !== "pf75" && round !== "pf76") {
    log(`No call was made. Name the round: ${Object.keys(ROUNDS).join(" or ")}.`);
    process.exitCode = 1;
    return;
  }
  const { name, goName, limitUsd } = ROUNDS[round];
  const folder = `private/${round}-b`;
  const spend = `${folder}/spend.json`;
  // Read before any settings file is loaded, so a file can never give a go.
  if (process.env[goName] !== "yes") {
    log(`No call was made. A real run needs ${goName}=yes, set only after the owner typed “go ${name}-B”.`);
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

  mkdirSync(folder, { recursive: true });
  const before = existsSync(spend) ? Number(JSON.parse(readFileSync(spend, "utf8")).spentUsd) : 0;
  // A damaged count must not read as nothing spent.
  const budget = createBudget(limitUsd, Number.isFinite(before) ? before : limitUsd, (spentUsd) => writeFileSync(spend, JSON.stringify({ spentUsd })));
  process.exitCode = (await runResearchPart({ env: process.env, budget, log, list, folder: `${folder}/briefs`, limitUsd })) === 0 ? 0 : 1;
  log(`\nSpent on ${name} Phase B so far: $${budget.spentUsd().toFixed(4)} of $${limitUsd.toFixed(2)} (list prices).`);
}

void main();
