import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The two AI routes read their instruction texts from these files (lib/icp/instructions.ts, lib/email/instructions.ts).
  outputFileTracingIncludes: {
    "/api/profile": ["./docs/wording/ICP-INSTRUCTIONS.md"],
    "/api/draft": ["./docs/wording/EMAIL-INSTRUCTIONS.md"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
