import { describe, expect, it } from "vitest";
import { exportCsv } from "@/lib/csv/export";
import { decodeCsv, fileKind } from "@/lib/csv/decode";
import { importCsv, readColumns } from "@/lib/csv/import";
import { rankLeads } from "@/lib/ranking/rank";
import { exportRows } from "@/lib/results/rows";
import { tableRows } from "@/lib/results/table";
import { exampleIcp } from "./helpers";

// PF-107: a file as it really is, all of its troubles at once. Every name is invented, every address on a reserved domain.

const PROFILE = exampleIcp({ industries: ["dairy"], sizeBands: ["1001-5000"], hqCountries: ["germany"], buyers: [{ role: "operations", levels: ["director"] }] });

/** Windows-1252, as German Excel saves "CSV": one byte for each letter, also for the ones with dots. */
const ansi = (text: string) => Uint8Array.from([...text], (c) => (c === "–" ? 0x96 : c.charCodeAt(0)));

const HEAD = "Vorname;Nachname;Firma;Funktion;Branche;Mitarbeiter;Land;E-Mail";
const person = (i: number) => `Jürgen${i};Mustermann;Beispiel Werke ${i % 700} GmbH;Produktionsleiter;Molkerei;1.200;Deutschland;j${i}@example.org`;
const LINES = [
  "Messe Kontakte – Frühjahr (erfunden);;;;;;;",
  ";;;;;;;",
  HEAD,
  "Jörg;Müller;Käse Muster AG;Betriebsleiter;Molkerei;1.200;Deutschland;joerg@example.com",
  "Anna;Beispiel;Käse Muster AG;Einkauf;Molkerei;1 200;Deutschland;",
  ";;;;;;;",
  "",
  "Ömer;Test;Käse Muster AG;Technischer Leiter;Molkerei;ca. 1.200 Mitarbeiter;Deutschland;",
  '=HYPERLINK("https://example.net");Sample;+49 30 0000000 AG;@cmd;Molkerei;-5;Deutschland;',
  ...Array.from({ length: 1996 }, (_, i) => person(i)),
];
const BYTES = ansi(LINES.join("\r\n"));

describe("a real file, 2,000 rows of it", () => {
  const text = decodeCsv(BYTES);
  const columns = readColumns(text)!;
  const land = columns.ask.find((a) => a.field === "hqCountry")!;
  const read = importCsv(text, { hqCountry: land.column });
  if (!read.ok) throw new Error(read.error.kind);
  const ranked = rankLeads(read.leads, PROFILE).ranked;
  const by = (name: string) => ranked.find((r) => r.lead.person.fullName === name)!;

  it("is text, and keeps its dots over the letters", () => {
    expect(fileKind(BYTES)).toBe("text");
    expect(by("Jörg Müller").lead.company.name).toBe("Käse Muster AG");
  });

  it("finds the column names under the title and reads every row but the empty ones", () => {
    expect(columns.headerRow).toBe(3);
    expect(read.leads).toHaveLength(2000);
    expect(read.skipped).toEqual([]);
  });

  it("reads German numbers, job titles and industry words", () => {
    for (const name of ["Jörg Müller", "Anna Beispiel", "Ömer Test"]) expect(by(name).lead.company.sizeRange, name).toBe("1001-5000");
    expect(by("Jörg Müller").fit).toBe("high");
    expect(by("Ömer Test").fit).toBe("high");
    expect(by("Anna Beispiel").fit).not.toBe("high");
  });

  it("keeps all three people of one company", () => {
    expect(ranked.filter((r) => r.lead.company.name === "Käse Muster AG")).toHaveLength(3);
    expect(read.repeats).toEqual([]);
  });

  it("gives no cell to a spreadsheet as a formula", () => {
    const rows = tableRows(ranked);
    for (const target of ["hubspot", "pipedrive"] as const) {
      const file = exportCsv(exportRows(ranked, new Set(rows.map((r) => r.id)), {}), target);
      for (const line of file.slice(1).split("\r\n").slice(1)) {
        const cells = line.match(/("(?:[^"]|"")*"|[^,]*)(,|$)/g) ?? [];
        for (const cell of cells) expect(cell).not.toMatch(/^"?[=+\-@\t\r]/);
      }
    }
  });
});
