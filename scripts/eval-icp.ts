import { existsSync } from "node:fs";
import { runEval } from "../lib/eval/run";

// npm run eval:icp -- --dry     scores the saved answers; no call.
// ICP_EVAL_GO=yes npm run eval:icp     a REAL run against the AI service. Only the owner sets ICP_EVAL_GO.

async function main() {
  const argv = process.argv.slice(2);
  // Read before any settings file is loaded, so a file can never give the go.
  const go = process.env.ICP_EVAL_GO;
  // Only a real run with the go needs the key: then the owner's local settings are loaded, as `npm run dev` would.
  const settings = ".env.local";
  if (!argv.includes("--dry") && go === "yes" && existsSync(settings)) process.loadEnvFile(settings);
  process.exitCode = await runEval(argv, { ...process.env, ICP_EVAL_GO: go }, { log: (line) => console.log(line) });
}

void main();
