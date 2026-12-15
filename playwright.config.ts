import { existsSync } from "node:fs";
import { defineConfig, firefox, webkit } from "@playwright/test";

// The page in a real browser. The PRODUCTION build is served on port 3200 (3000 is for `npm run dev`; 3100 is Career Co-pilot's browser test),
// with data and AI switched off in the server. Specs are e2e/*.e2e.ts: vitest only looks in tests/.

// PF-85: `PF_E2E_PORT=3201 npm run e2e` runs on another port, when 3200 is held by a server from an earlier run.
const PORT = Number(process.env.PF_E2E_PORT ?? 3200);
/** An invented code for this server only, so that the browser test can try a right and a wrong one. It opens nothing: data and AI are off. */
export const E2E_ACCESS_CODE = "invented-e2e-access-code-000000";

/** The smoke set for Safari's and Firefox's engines (PF-56). Chromium has all the other tests. */
const SMOKE = "**/engines.e2e.ts";
// An engine is tried only where it is installed (`npm run e2e` stays usable without it). GitHub installs both and asks for both by
// name (`npm run e2e:engines`), so a missing one fails there instead of being skipped.
const ENGINES = Object.entries({ webkit, firefox }).filter(([, engine]) => existsSync(engine.executablePath()));

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.ts",
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  // On GitHub a failed test is also written as a note on the run: the notes can be read without signing in, the log cannot.
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }], ...(process.env.CI ? ([["github"]] as const) : [])],
  outputDir: "test-results",
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", testIgnore: SMOKE, use: { browserName: "chromium", viewport: { width: 1280, height: 800 } } },
    { name: "phone", testIgnore: SMOKE, use: { browserName: "chromium", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    ...ENGINES.map(([name]) => ({ name, testMatch: SMOKE, use: { browserName: name as "webkit" | "firefox", viewport: { width: 1280, height: 800 } } })),
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
    // PIPEFINCH_TEST_DRAFTS: this build shows the two hand-written drafts of fixtures/demo for two demo leads (next.config.ts).
    env: { DATA_ENABLED: "false", AI_ENABLED: "false", OWN_KEYS_ENABLED: "false", PIPEFINCH_ACCESS_CODE: E2E_ACCESS_CODE, PIPEFINCH_TEST_DRAFTS: "invented", NEXT_TELEMETRY_DISABLED: "1" },
  },
});
