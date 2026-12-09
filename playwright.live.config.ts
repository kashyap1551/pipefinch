import { defineConfig } from "@playwright/test";
import { LIVE_URL, LOCAL_PORT, LOCAL_URL } from "./smoke/targets";

// PF-64: one read-only run against the real site, and a verdict. NOT part of `npm run verify` or of GitHub's checks: it needs the network
// and runs only when called (`npm run smoke:live`). The page is opened by a headless browser; smoke/live.smoke.ts aborts every request
// that is not a read, so that nothing can be written to the live site. The local build on port 3300 is only for the comparison of words
// ("same build"); 3200 is the browser tests' and 3100 is Career Co-pilot's.

/** An invented code for the local server only, so that the local page has the same "Enter access code" as the live one. It opens nothing. */
const LOCAL_CODE = "invented-smoke-access-code-000000";

export default defineConfig({
  testDir: "./smoke",
  testMatch: "**/*.smoke.ts",
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  outputDir: "test-results/live",
  globalSetup: "./smoke/setup.ts",
  globalTeardown: "./smoke/verdict.ts",
  use: { baseURL: LIVE_URL, trace: "off" },
  projects: [
    { name: "desktop", use: { browserName: "chromium", viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { browserName: "chromium", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${LOCAL_PORT}`,
    url: LOCAL_URL,
    reuseExistingServer: false,
    timeout: 300_000,
    // Data and AI are "true" because the live pages show what a site with both on shows ("Suggest my customer profile"). There is no key in
    // this server, and nothing here asks it for a real search or a draft, so nothing can leave for a provider.
    // The four keys are set to empty here, so that none can be read from a settings file of this computer: a variable already set is not
    // overridden by a file. The local build can therefore never reach a provider.
    env: { DATA_ENABLED: "true", AI_ENABLED: "true", OWN_KEYS_ENABLED: "false", PDL_API_KEY: "", HUNTER_API_KEY: "", GROQ_API_KEY: "", OPENROUTER_API_KEY: "", PIPEFINCH_ACCESS_CODE: LOCAL_CODE, NEXT_TELEMETRY_DISABLED: "1" },
  },
});
