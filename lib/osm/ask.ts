import { dataCall, logCall } from "../log/call";
import { OVERPASS_URL, cityQuery, parseCityAnswer, type City, type OsmEntry } from "./overpass";

// The one request to the public Overpass API, for the command run by hand (scripts/osmDay0.ts). The site never sends it.
// PF-47: it writes one log line, whether it works or not.

export type CityAnswer = { dataAsOf: string; entries: OsmEntry[]; answerBytes: number };

export async function askCity(city: City, userAgent: string): Promise<CityAnswer> {
  const started = Date.now();
  let status: number | null = null;
  let results: number | null = null;
  try {
    const response = await fetch(OVERPASS_URL, {
      method: "POST",
      headers: { "User-Agent": userAgent },
      body: new URLSearchParams({ data: cityQuery(city) }),
      redirect: "error",
      signal: AbortSignal.timeout(240_000),
    });
    status = response.status;
    const text = await response.text();
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300)}`);
    const { dataAsOf, entries } = parseCityAnswer(JSON.parse(text), city.name);
    results = entries.length;
    return { dataAsOf, entries, answerBytes: Buffer.byteLength(text) };
  } finally {
    logCall(dataCall("osm:day0", "openstreetmap", { ok: results !== null, status, ms: Date.now() - started, results }));
  }
}
