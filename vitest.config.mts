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
    unstubGlobals: true,
    unstubEnvs: true,
  },
});
