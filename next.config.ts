import type { NextConfig } from "next";

// For the browser tests' build alone (playwright.config.ts): two HAND-WRITTEN drafts take the place of the prepared drafts of the
// demo (lib/demo/preparedSource.ts). No AI wrote them. Never set this on a host.
const testDrafts: Record<string, string> =
  process.env.PIPEFINCH_TEST_DRAFTS === "invented" ? { "@/lib/demo/preparedDrafts.json": "./fixtures/demo/preparedDrafts.json" } : {};

const nextConfig: NextConfig = {
  // The two AI routes read their instruction texts from these files (lib/icp/instructions.ts, lib/email/instructions.ts).
  outputFileTracingIncludes: {
    "/api/profile": ["./docs/wording/ICP-INSTRUCTIONS.md"],
    "/api/draft": ["./docs/wording/EMAIL-INSTRUCTIONS.md"],
  },
  turbopack: {
    resolveAlias: testDrafts,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
