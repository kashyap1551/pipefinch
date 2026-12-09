import { writeFileSync } from "node:fs";
import { readFindings, verdictOf } from "./findings";

// After a run: every check with its evidence, then the verdict, printed and kept in screenshots/pf-64/ (for the report).
export default function teardown() {
  const findings = readFindings();
  const { verdict, reason } = verdictOf(findings);
  const lines = findings.map((f) => `${f.ok ? "PASS" : "FAIL"} [${f.severity}] ${f.project} | ${f.check} | ${f.evidence}`);
  const text = [...lines, "", `VERDICT: ${verdict}`, `REASON: ${reason}`, `CHECKS: ${findings.filter((f) => f.ok).length} passed, ${findings.filter((f) => !f.ok).length} failed`].join("\n");
  writeFileSync("screenshots/pf-64/verdict.txt", text + "\n");
  console.log(`\n${text}\n`);
  // A verdict of DO NOT SHIP is a failed run, so that a script can tell.
  if (verdict === "DO NOT SHIP") process.exitCode = 1;
}
