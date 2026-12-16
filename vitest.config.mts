import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Lets tests import with the same "@/..." paths the app uses.
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    // Every test starts with a clean environment and with the network blocked.
    setupFiles: ["./tests/setup/cleanEnv.ts", "./tests/setup/networkGuard.ts"],
    // PF-91: 5 s is Vitest's default. On a shared computer under load (other projects' browser runs: load average near 30) the first test of a
    // file, which also loads the heavy modules, passed in 1 s alone and timed out at 5 s three times in one night. 15 s is for that load; a test
    // that really hangs still fails.
    testTimeout: 15_000,
    unstubGlobals: true,
    unstubEnvs: true,
  },
});
