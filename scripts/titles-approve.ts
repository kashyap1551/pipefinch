import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { approveTitles } from "../lib/ranking/titleApprove";
import type { ApprovedTitle } from "../lib/ranking/titleRules";

// PF-84: `npm run titles:approve -- path/to/ai-read-job-titles.json`
// Adds every entry marked "approved": true to lib/ranking/approvedTitles.json (the word list's second shelf). Makes no network call.

const FILE = join(process.cwd(), "lib", "ranking", "approvedTitles.json");
const given = process.argv[2];
if (!given) {
  console.log("Give the downloaded file: npm run titles:approve -- path/to/ai-read-job-titles.json");
  process.exit(1);
}

const current = JSON.parse(readFileSync(FILE, "utf8")) as ApprovedTitle[];
const { next, added, skipped, error } = approveTitles(readFileSync(given, "utf8"), current);
if (error) {
  console.log(error);
  process.exit(1);
}
if (added.length) writeFileSync(FILE, `${JSON.stringify(next, null, 2)}\n`);
console.log(`Added ${added.length}. Left out ${skipped.length}${skipped.length ? ":" : "."}`);
for (const { title, why } of skipped) console.log(`  - ${title} (${why})`);
if (added.length) console.log("Review the change in lib/ranking/approvedTitles.json, then run npm run verify before committing.");
