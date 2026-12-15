import { existsSync, readFileSync } from "node:fs";
import { createBudget } from "../lib/ai/budget";
import { describeRun, LIMIT_USD, rescore, runTitleSet, type Choice, type TitleRun } from "../lib/eval/pf84";
import { readTitleSet } from "../lib/eval/titleSet";

// PF-84, Phase B. One real call with the 50 titles of docs/quality/TITLE-SET.md, through the default route (OpenRouter).
//   npm run pf84 -- --dry                  prints what would be asked; no AI, no key, no cost
//   PF84_GO=yes npm run pf84               the real, paid run with Claude Haiku 5.5; stops before the spend passes US$0.20
//   PF84_GO=yes npm run pf84 -- --sonnet   the same with Claude Sonnet 5.5, only if Haiku failed
//   npm run pf84 -- --rescore haiku|sonnet  scores the SAVED answers of an earlier run on the set as it stands now (a corrected expected answer); no call, no cost
// Everything it writes goes to private/pf84/ (never committed).

const FOLDER = "private/pf84";
const SET = "docs/quality/TITLE-SET.md";

async function main() {
  const log = (line: string) => console.log(line);
  // Read before any settings file is loaded, so a file can never give the go.
  const go = process.env.PF84_GO;
  const set = readTitleSet(readFileSync(SET, "utf8"));

  if (process.argv.includes("--dry")) {
    log(`Would ask about ${set.length} titles in one call, limit US$${LIMIT_USD.toFixed(2)}. No call was made.`);
    return;
  }
  const again = process.argv.indexOf("--rescore");
  if (again >= 0) {
    const choice = process.argv[again + 1] === "sonnet" ? "sonnet" : "haiku";
    const file = `${FOLDER}/result-${choice}.json`;
    if (!existsSync(file)) {
      log(`No saved run at ${file}. No call was made.`);
      process.exitCode = 1;
      return;
    }
    for (const line of describeRun(rescore(set, JSON.parse(readFileSync(file, "utf8")) as TitleRun))) log(line);
    return;
  }
  if (go !== "yes") {
    log("No call was made. The real run needs PF84_GO=yes.");
    process.exitCode = 1;
    return;
  }
  // Only a real run with the go needs the keys: the owner's local settings are loaded as `npm run dev` would, and never printed.
  const settings = ".env.local";
  if (existsSync(settings)) process.loadEnvFile(settings);

  const choice: Choice = process.argv.includes("--sonnet") ? "sonnet" : "haiku";
  const run = await runTitleSet({ env: process.env, budget: createBudget(LIMIT_USD), log, set, choice, folder: FOLDER });
  for (const line of describeRun(run)) log(line);
}

void main();
