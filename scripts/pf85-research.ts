import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createBudget } from "../lib/ai/budget";
import { companyHost } from "../lib/research/address";
import { getPublic } from "../lib/research/net";
import { readSite } from "../lib/research/site";
import { runResearches, type CompanyList } from "../lib/eval/pf82";

// PF-85. One real research for each of six real companies, through the default route (OpenRouter).
//   npm run pf85 -- --peek               reads the companies' public pages the way the app does (robots.txt first); no AI, no key, no cost
//   PF85_GO=yes npm run pf85             the real, paid run; stops before the spend passes US$0.60
// The companies are listed in private/pf85/companies.json: {"offer": "…", "companies": [{"name": "…", "domain": "…", "jobTitle": "…"}]}.
// Everything it writes goes to private/pf85/ (never committed): real pages may name real people.

const FOLDER = "private/pf85";
/** The round's cap (docs/rounds/PF-85.md) and its six companies. */
const LIMIT_USD = 0.6;
const COMPANIES_RUN = 6;
const COMPANIES = `${FOLDER}/companies.json`;

async function main() {
  const log = (line: string) => console.log(line);
  // Read before any settings file is loaded, so a file can never give the go.
  const go = process.env.PF85_GO;

  if (!existsSync(COMPANIES)) {
    log(`No call was made. First write ${COMPANIES}.`);
    process.exitCode = 1;
    return;
  }
  const list = JSON.parse(readFileSync(COMPANIES, "utf8")) as CompanyList;

  if (process.argv.includes("--peek")) {
    log("Reading public pages only. No AI, no key, no cost.");
    for (const company of list.companies) {
      const host = companyHost(company.domain);
      const site = host ? await readSite(host, getPublic()) : null;
      log(site?.ok ? `${company.name}: ${site.pages.map((p) => `${p.kind} ${p.url} (${p.text.length} characters)`).join("; ")}` : `${company.name}: cannot be read (${site ? site.why : "no address"})`);
    }
    return;
  }

  if (go !== "yes") {
    log("No call was made. The real run needs PF85_GO=yes.");
    process.exitCode = 1;
    return;
  }
  // Only a real run with the go needs the keys: the owner's local settings are loaded as `npm run dev` would, and never printed.
  const settings = ".env.local";
  if (existsSync(settings)) process.loadEnvFile(settings);

  mkdirSync(FOLDER, { recursive: true });
  const budget = createBudget(LIMIT_USD);
  const results = await runResearches({ env: process.env, budget, log, list, folder: FOLDER, max: COMPANIES_RUN, limitUsd: LIMIT_USD });
  writeFileSync(`${FOLDER}/result.json`, JSON.stringify(results.map(({ name, host, ran, why, costUsd, verdict }) => ({ name, host, ran, why, costUsd, pass: verdict?.pass, bars: verdict?.bars })), null, 2));
}

void main();
