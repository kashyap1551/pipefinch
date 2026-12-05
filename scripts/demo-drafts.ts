import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { runDemoDrafts } from "../lib/eval/demoDraftsRun";

// npm run demo:drafts                                             says what it would do; no call.
// AI_ENABLED=true DEMO_DRAFTS_GO=yes npm run demo:drafts          a REAL run against the AI service. Only the owner sets these.

const FILE = "lib/demo/preparedDrafts.json";

async function main() {
  // Both read before any settings file is loaded, so a file can never switch this run on.
  const go = process.env.DEMO_DRAFTS_GO;
  const ai = process.env.AI_ENABLED;
  // Only a real run with both needs the key: then the owner's local settings are loaded, as `npm run dev` would.
  const settings = ".env.local";
  if (go === "yes" && ai === "true" && existsSync(settings)) process.loadEnvFile(settings);
  process.exitCode = await runDemoDrafts(
    { ...process.env, DEMO_DRAFTS_GO: go, AI_ENABLED: ai },
    {
      log: (line) => console.log(line),
      read: () => (existsSync(FILE) ? readFileSync(FILE, "utf8") : null),
      // Written beside the file and then moved over it: a stopped run never leaves half a file.
      write: (text) => {
        writeFileSync(`${FILE}.part`, text, "utf8");
        renameSync(`${FILE}.part`, FILE);
      },
    },
  );
}

void main();
