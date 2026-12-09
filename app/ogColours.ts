// PF-67: the colours of the preview picture (app/opengraph-image.tsx). The picture is drawn by a server-side renderer that cannot read the
// page's CSS variables, so the values are written here; tests/sharing.test.ts fails if one is no longer a value of ".navy" in
// app/globals.css, so that they cannot drift from the website's hero.
export const OG = {
  glow: "#2a54d6",
  high: "#12286b",
  low: "#071131",
  white: "#ffffff",
  softWhite: "rgba(255,255,255,0.84)",
} as const;
