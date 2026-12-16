import { existsSync, readFileSync } from "node:fs";
import { createBudget } from "../lib/ai/budget";
import { readPrepared } from "../lib/demo/prepared";
import { describeDry, describeRun, FOLDER, LIMIT_USD, pf97Jobs, runPf97 } from "../lib/eval/pf97";

// PF-97: the draft that uses what the research found, on the 8 invented leads of the US example, new draft against old, for blind rating.
//   npm run pf97                dry run: prints the leads, the reasons, the model, the price and the estimated cost; no AI, no key, no cost
//   PF97_GO=yes npm run pf97    the real, paid run with Claude Haiku 5.5 through OpenRouter; stops before the spend passes US$0.20
// Everything a real run writes goes to private/pf97/ (never committed). lib/demo/preparedDrafts.json is not touched.

const PREPARED = "lib/demo/preparedDrafts.json";

async function main() {
  const log = (line: string) => console.log(line);
  // Read before any settings file is loaded, so a file can never give the go.
  const go = process.env.PF97_GO;
  const jobs = await pf97Jobs(readPrepared(existsSync(PREPARED) ? JSON.parse(readFileSync(PREPARED, "utf8")) : []));

  if (go !== "yes") {
    for (const line of describeDry(jobs)) log(line);
    return;
  }
  // Only a real run with the go needs the keys: the owner's local settings are loaded as `npm run dev` would, and never printed.
  const settings = ".env.local";
  if (existsSync(settings)) process.loadEnvFile(settings);

  const run = await runPf97({ env: process.env, budget: createBudget(LIMIT_USD), log, jobs, folder: FOLDER });
  for (const line of describeRun(run)) log(line);
}

void main();
