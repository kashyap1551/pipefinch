/**
 * The text of a CSV file. UTF-8 where the bytes are valid UTF-8; otherwise the Western European encoding (windows-1252) that
 * German Excel writes, so that umlauts survive. Safe to load in the browser.
 */
export function decodeCsv(bytes: Uint8Array): string {
  // Excel's "Unicode text" is UTF-16 with a byte order mark.
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes.subarray(2));
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes.subarray(2));
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** What a chosen file is, from its first bytes: an Excel workbook and a picture are not text, and the page says which it is. */
export function fileKind(bytes: Uint8Array): "text" | "excel" | "other" {
  const starts = (...magic: number[]) => magic.every((byte, i) => bytes[i] === byte);
  if (starts(0x50, 0x4b, 0x03, 0x04) || starts(0xd0, 0xcf, 0x11, 0xe0)) return "excel";
  if (starts(0xff, 0xfe) || starts(0xfe, 0xff)) return "text";
  // A NUL byte in the first part of the file: it is not a text file.
  return bytes.subarray(0, 4000).includes(0) || starts(0x25, 0x50, 0x44, 0x46) ? "other" : "text";
}
