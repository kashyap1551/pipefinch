// Where the smoke test looks. The live site is read; the local build (only to compare words with) is started by playwright.live.config.ts.
export const LIVE_URL = process.env.LIVE_URL ?? "https://pipefinch.vercel.app";
// Not 3200 (the browser tests), 3100 (Career Co-pilot) or 3300 (found in use by another program on 2026-12-09).
export const LOCAL_PORT = Number(process.env.SMOKE_LOCAL_PORT ?? 3350);
export const LOCAL_URL = `http://127.0.0.1:${LOCAL_PORT}`;
