import { existsSync, readFileSync } from "node:fs";
import { createBudget } from "../lib/ai/budget";
import { describeEstimate, describeRun, estimateRun, LIMIT_USD, readPairs, runPairs } from "../lib/eval/pf88";
import { readMeaningInstructions } from "../lib/research/instructions";

// PF-88: the meaning check on the 20 hand-written pairs of fixtures/meaning/pairs.json.
//   npm run pf88                dry run: prints the pairs, calls, tokens, model, price and the estimated cost; no AI, no key, no cost
//   PF88_GO=yes npm run pf88    the real, paid run with Claude Haiku 5.5 through OpenRouter; stops before the spend passes US$0.05
// Everything a real run writes goes to private/pf88/ (never committed).

const FOLDER = "private/pf88";
const PAIRS = "fixtures/meaning/pairs.json";

async function main() {
  const log = (line: string) => console.log(line);
  // Read before any settings file is loaded, so a file can never give the go.
  const go = process.env.PF88_GO;
  const pairs = readPairs(readFileSync(PAIRS, "utf8"));

  if (go !== "yes") {
    for (const line of describeEstimate(estimateRun(pairs, readMeaningInstructions()))) log(line);
    return;
  }
  // Only a real run with the go needs the keys: the owner's local settings are loaded as `npm run dev` would, and never printed.
  const settings = ".env.local";
  if (existsSync(settings)) process.loadEnvFile(settings);

  const run = await runPairs({ env: process.env, budget: createBudget(LIMIT_USD), log, pairs, folder: FOLDER });
  for (const line of describeRun(run)) log(line);
}

void main();
