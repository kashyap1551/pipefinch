import { defineConfig } from "@playwright/test";

// The page in a real browser. The PRODUCTION build is served on port 3200 (3000 is for `npm run dev`; 3100 is Career Co-pilot's browser test),
// with data and AI switched off in the server. Specs are e2e/*.e2e.ts: vitest only looks in tests/.

const PORT = 3200;

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.ts",
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  outputDir: "test-results",
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { browserName: "chromium", viewport: { width: 1280, height: 800 } } },
    { name: "phone", use: { browserName: "chromium", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: { DATA_ENABLED: "false", AI_ENABLED: "false", OWN_KEYS_ENABLED: "false", NEXT_TELEMETRY_DISABLED: "1" },
  },
});
