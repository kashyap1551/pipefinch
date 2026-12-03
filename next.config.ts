import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The profile route reads its instruction text from this file (lib/icp/instructions.ts).
  outputFileTracingIncludes: { "/api/profile": ["./docs/wording/ICP-INSTRUCTIONS.md"] },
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
