import { spawnSync } from "node:child_process";
import { GATES, lastLines } from "./verifySummary";

// npm run verify: the four gates before a commit, in order, ONE line each. On the first failure it prints the end of that gate's output and exits
// non-zero. The gates run with data and AI switched off, whatever the shell or .env.local says.

const env = { ...process.env, FORCE_COLOR: "0", DATA_ENABLED: "false", AI_ENABLED: "false", OWN_KEYS_ENABLED: "false", NEXT_TELEMETRY_DISABLED: "1" };

for (const gate of GATES) {
  let output = "";
  let status: number | null = 0;
  for (const [command, ...args] of gate.commands) {
    const r = spawnSync(command, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, env });
    output += `${r.stdout ?? ""}${r.stderr ?? ""}`;
    status = r.status;
    if (status !== 0) break;
  }
  const result = gate.read(output, status);
  console.log(result.line);
  if (!result.ok) {
    console.log(lastLines(output));
    process.exit(1);
  }
}
console.log("verify OK");
