import { ImageResponse } from "next/og";
import { OG } from "./ogColours";
import { UI } from "./wording";

// PF-67: the picture a chat app shows when the link is pasted. Made by code at build time from the landing page's own approved promise;
// the colours are the navy of the website's hero (app/globals.css, ".navy"). No font is fetched and no host is asked.
export const alt = `Pipefinch. ${UI.landingPromise}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 96px",
          color: OG.white,
          background: `linear-gradient(135deg, ${OG.glow} 0%, ${OG.high} 45%, ${OG.low} 100%)`,
        }}
      >
        <div style={{ display: "flex", fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>Pipefinch</div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 84, fontWeight: 700, lineHeight: 1.08, letterSpacing: -2 }}>{UI.landingPromise}</div>
        <div style={{ display: "flex", marginTop: 36, fontSize: 32, lineHeight: 1.35, color: OG.softWhite }}>{UI.landingLine}</div>
      </div>
    ),
    { ...size },
  );
}
