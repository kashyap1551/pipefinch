import { mkdirSync, writeFileSync } from "node:fs";

// Before a run: an empty list of findings, and the folder of the pictures.
export default function setup() {
  mkdirSync("test-results/live", { recursive: true });
  mkdirSync("screenshots/pf-64", { recursive: true });
  writeFileSync("test-results/live/findings.jsonl", "");
}
