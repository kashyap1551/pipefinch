/**
 * The text of a CSV file. UTF-8 where the bytes are valid UTF-8; otherwise the Western European encoding (windows-1252) that
 * German Excel writes, so that umlauts survive. Safe to load in the browser.
 */
export function decodeCsv(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
