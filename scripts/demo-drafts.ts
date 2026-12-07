import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { parseDemoDraftsArgs } from "../lib/eval/demoDraftsArgs";
import { readRedo } from "../lib/eval/demoDraftsRedo";
import { readPrepared } from "../lib/demo/prepared";
import { runDemoDrafts } from "../lib/eval/demoDraftsRun";
import { reviewFileText } from "../lib/eval/demoDraftsReviewFile";

// npm run demo:drafts                                             says what it would do; no call.
// AI_ENABLED=true DEMO_DRAFTS_GO=yes npm run demo:drafts          a REAL run against the AI service. Only the owner sets these.
// npm run demo:drafts -- --redo-all --dry                         PF-42: the plan, the cost estimate and the hash for asking again for every draft in the file; no call.
// AI_ENABLED=true DEMO_DRAFTS_GO=yes npm run demo:drafts -- --redo-all   a REAL run that asks again for each of them. Only the owner sets these.
// npm run demo:drafts -- --redo-refused --dry                     PF-43: the plan for asking once more only for the drafts today's checks refuse; no call.
// AI_ENABLED=true DEMO_DRAFTS_GO=yes npm run demo:drafts -- --redo-refused   a REAL run that asks once more for those. Only the owner sets these.
// npm run demo:drafts -- --review-file                            PF-42: writes local-data/demo-drafts-review.md for the reviewer; no call.

const FILE = "lib/demo/preparedDrafts.json";
const REDO = "local-data/demo-drafts-redo.json"; // git-ignored: the old and the refused drafts
const REVIEW = "local-data/demo-drafts-review.md"; // git-ignored: the reviewer's reading file

/** Written beside the file and then moved over it: a stopped run never leaves half a file. */
function writeWhole(path: string, text: string) {
  mkdirSync("local-data", { recursive: true });
  writeFileSync(`${path}.part`, text, "utf8");
  renameSync(`${path}.part`, path);
}

async function main() {
  const args = parseDemoDraftsArgs(process.argv.slice(2));
  if (!args.ok) {
    console.log(args.message);
    process.exitCode = 1;
    return;
  }
  if (args.mode === "review") {
    const prepared = readPrepared(existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : []);
    const text = reviewFileText(prepared, readRedo(existsSync(REDO) ? readFileSync(REDO, "utf8") : null));
    writeWhole(REVIEW, text);
    console.log(`Wrote ${REVIEW} (${prepared.length} jobs). It is a local working file and is not committed. No call was made.`);
    return;
  }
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
      write: (text) => writeWhole(FILE, text),
      redoAll: args.redoAll,
      redoRefused: args.redoRefused,
      dry: args.dry,
      store: { read: () => (existsSync(REDO) ? readFileSync(REDO, "utf8") : null), write: (text) => writeWhole(REDO, text) },
    },
  );
}

void main();
