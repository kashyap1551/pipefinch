import type { Metadata } from "next";
import { UI } from "./wording";

// PF-67: the site-wide head tags. The address is the live site's (its own picture's address must be absolute for a chat app to fetch it,
// and a preview build's own address would be behind Vercel's login).
export const SITE_URL = "https://pipefinch.vercel.app";

// The page's own <title> is what a chat app shows as the title; the picture comes from app/opengraph-image.tsx
// (node_modules/next/dist/docs/app/api-reference/file-conventions/metadata/opengraph-image.md).
export const SITE_METADATA: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: UI.title,
  description: UI.description,
  openGraph: { type: "website", siteName: "Pipefinch" },
  twitter: { card: "summary_large_image" },
};
