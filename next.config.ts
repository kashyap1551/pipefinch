import type { NextConfig } from "next";

// For the browser tests' build alone (playwright.config.ts): two HAND-WRITTEN drafts take the place of the prepared drafts of the
// demo (lib/demo/preparedSource.ts). No AI wrote them. Never set this on a host.
const testDrafts: Record<string, string> =
  process.env.PIPEFINCH_TEST_DRAFTS === "invented" ? { "@/lib/demo/preparedDrafts.json": "./fixtures/demo/preparedDrafts.json" } : {};

// PF-106: what every answer of the site says about itself. Without nonces, so that the pages stay prebuilt
// (node_modules/next/dist/docs/app/guides/content-security-policy.md). The browser may connect to the site itself and to the
// webhook address a person types for "Send to my CRM": https, or their own computer.
const CONTENT_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self' https: http://localhost:* http://127.0.0.1:*",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

export const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CONTENT_POLICY },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: "/(.*)", headers: SECURITY_HEADERS }],
  // The AI routes read their instruction texts from these files (lib/icp/instructions.ts, lib/email/instructions.ts,
  // lib/research/instructions.ts).
  outputFileTracingIncludes: {
    "/api/profile": ["./docs/wording/ICP-INSTRUCTIONS.md", "./docs/wording/ICP-SITE-NOTE.md"],
    "/api/search": ["./docs/wording/TITLE-INSTRUCTIONS.md"],
    "/api/draft": ["./docs/wording/EMAIL-INSTRUCTIONS.md"],
    "/api/research": ["./docs/wording/RESEARCH-INSTRUCTIONS.md", "./docs/wording/BRIEF-INSTRUCTIONS.md", "./docs/wording/MEANING-INSTRUCTIONS.md"],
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
