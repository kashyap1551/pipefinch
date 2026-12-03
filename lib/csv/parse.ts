// A CSV reader after RFC 4180: quoted cells may hold the delimiter, line breaks and doubled quotes. Also takes a byte order mark,
// plain \n line endings, and the semicolon that German Excel writes.

export type Delimiter = "," | ";";

export type CsvRecord = {
  cells: string[];
  /** Set when the row could not be read cleanly. After an unclosed quote nothing more of the file can be told apart. */
  problem?: "broken_quotes" | "unclosed_quote";
};

export type Csv = { delimiter: Delimiter; records: CsvRecord[] };

/** Whichever of the two occurs more often in the header row, outside quotes. A comma unless the semicolon wins. */
function detectDelimiter(text: string): Delimiter {
  let quoted = false;
  let commas = 0;
  let semicolons = 0;
  for (const char of text) {
    if (char === '"') quoted = !quoted;
    else if (quoted) continue;
    else if (char === ",") commas++;
    else if (char === ";") semicolons++;
    else if (char === "\n" || char === "\r") break;
  }
  return semicolons > commas ? ";" : ",";
}

export function parseCsv(input: string): Csv {
  const text = input.replace(/^﻿/, "");
  const delimiter = detectDelimiter(text);
  const records: CsvRecord[] = [];

  let cells: string[] = [];
  let cell = "";
  let inQuotes = false;
  let closed = false; // the current cell was quoted and its quote has been closed
  let problem: CsvRecord["problem"];

  const endCell = () => {
    cells.push(cell);
    cell = "";
    closed = false;
  };
  const endRecord = () => {
    endCell();
    records.push(problem ? { cells, problem } : { cells });
    cells = [];
    problem = undefined;
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = false;
        closed = true;
      }
    } else if (char === delimiter) endCell();
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      endRecord();
    } else if (char === '"' && cell === "" && !closed) inQuotes = true;
    else {
      if (closed) problem = "broken_quotes";
      cell += char;
    }
  }
  if (inQuotes) problem = "unclosed_quote";
  if (inQuotes || closed || cell !== "" || cells.length > 0) endRecord();

  return { delimiter, records };
}
