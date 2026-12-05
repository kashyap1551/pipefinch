import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

// The demo as a visitor gets it (PF-18): a build WITHOUT the browser tests' hand-written drafts, so with the real
// lib/demo/preparedDrafts.json. Data and AI off. Run it by itself: `npx playwright test -c playwright.filled.config.ts`.
// It is not part of `npm run e2e`; a build it leaves behind is a normal one.

const PORT = 3201;

export default defineConfig({
  ...base,
  testMatch: "**/*.filled.ts",
  reporter: [["list"]],
  use: { ...base.use, baseURL: `http://127.0.0.1:${PORT}` },
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
    // Empty, so that a value in the shell cannot put the test drafts in the file's place.
    env: { DATA_ENABLED: "false", AI_ENABLED: "false", OWN_KEYS_ENABLED: "false", PIPEFINCH_TEST_DRAFTS: "", NEXT_TELEMETRY_DISABLED: "1" },
  },
});
