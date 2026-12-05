import { beforeEach } from "vitest";

// The tests must not depend on the shell they run in: a switch or a key set there (or by CI) is removed before every test.
// A test that wants one sets it itself with vi.stubEnv.
export const CLEARED_VARIABLES = [
  "DATA_ENABLED",
  "AI_ENABLED",
  "OWN_KEYS_ENABLED",
  "PDL_API_KEY",
  "HUNTER_API_KEY",
  "APOLLO_API_KEY",
  "GROQ_API_KEY",
  "GROQ_MODEL",
  "ICP_EVAL_GO",
  "EMAIL_EVAL_GO",
  "DEMO_DRAFTS_GO",
  "PIPEFINCH_TEST_DRAFTS",
  "PIPEFINCH_ACCESS_CODE",
  "PDL_DAILY_RECORD_CAP",
  "HUNTER_DAILY_LOOKUP_CAP",
  "AI_DAILY_CALL_CAP",
] as const;

function clear() {
  for (const name of CLEARED_VARIABLES) delete process.env[name];
}

clear(); // for code that reads the environment while a test file is being loaded
beforeEach(clear);
