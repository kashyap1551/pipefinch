import { afterEach, describe, expect, it, vi } from "vitest";
import { post } from "@/app/post";
import { askedFor, rowReason } from "@/app/results/plainReason";
import { UI } from "@/app/wording";
import { isEmptyForm, parseKeptForm, type KeptForm } from "@/lib/icp/keptForm";
import { leaveOutDropped, parseLeaveOut } from "@/lib/icp/ownCompany";
import { importCsv } from "@/lib/csv/import";
import { rankLeads } from "@/lib/ranking/rank";
import { ALL_FILTER, filterRows, tableRows } from "@/lib/results/table";
import { exampleIcp } from "./helpers";

// PF-106: the repairs that are plain code. Everything here is invented.

describe("an answer that is not our server's (issue 74)", () => {
  afterEach(() => vi.unstubAllGlobals());
  const answering = (body: string) => vi.stubGlobal("fetch", vi.fn(async () => new Response(body)));
  const failed = { ok: false, error: { kind: "request", message: UI.requestFailed } };

  it.each(["{}", "null", "[]", '"yes"', '{"ok":false}', '{"ok":false,"error":{}}', '{"ok":"yes"}', "<h1>Internal Server Error</h1>", ""])("is told as a failure: %s", async (body) => {
    answering(body);
    expect(await post("/api/draft", {}, "")).toEqual(failed);
  });

  it("passes our answers through as they are", async () => {
    answering('{"ok":true,"n":1}');
    expect(await post("/api/draft", {}, "")).toEqual({ ok: true, n: 1 });
    answering('{"ok":false,"error":{"kind":"daily_cap","message":"Try tomorrow."}}');
    expect(await post("/api/draft", {}, "")).toEqual({ ok: false, error: { kind: "daily_cap", message: "Try tomorrow." } });
  });
});

describe("a leave-out list longer than is used (issue 75)", () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => `company-${i}.example.com`).join("\n");

  it("counts the entries beyond the first 100", () => {
    expect(leaveOutDropped(many(100))).toEqual({ over: 0, wrongLength: 0 });
    expect(leaveOutDropped(many(2500))).toEqual({ over: 2400, wrongLength: 0 });
    expect(parseLeaveOut(many(2500))).toHaveLength(100);
  });

  it("counts entries that are too short or too long, and neither empty lines nor repeats", () => {
    expect(leaveOutDropped(`a\n\n${"x".repeat(101)}\nSample GmbH\nsample gmbh\n`)).toEqual({ over: 0, wrongLength: 2 });
  });
});

describe("the form kept for the open tab (issue 78)", () => {
  const kept: KeptForm = {
    description: "We sell invented cold-room sensors.",
    company: { name: "Invented Sensors", website: "", leaveOut: "Sample GmbH" },
    picks: ["dairy"],
    form: { industries: ["dairy"], anyIndustry: false, sizeBands: ["51-200"], hqCountries: ["germany"], buyers: [{ role: "operations", levels: ["director"] }], excludedIndustries: [] },
  };

  it("comes back as it was written", () => {
    expect(parseKeptForm(JSON.stringify(kept))).toEqual(kept);
  });

  it.each([null, "", "{not json", "{}", JSON.stringify({ ...kept, picks: ["no such industry"] }), JSON.stringify({ ...kept, form: { industries: "dairy" } })])("is dropped when it is not in our shape: %s", (text) => {
    expect(parseKeptForm(text)).toBeNull();
  });

  it("is not worth keeping when nothing was typed or chosen", () => {
    expect(isEmptyForm(kept)).toBe(false);
    expect(isEmptyForm({ description: "", company: { name: "", website: "", leaveOut: "" }, picks: [], form: null })).toBe(true);
  });
});

const PROFILE = exampleIcp({ industries: ["dairy"], sizeBands: ["51-200"], hqCountries: ["germany"], buyers: [{ role: "operations", levels: ["director"] }] });
const FILE = [
  "Full Name,Company,Title,Industry,# Employees,Company Country",
  "Jamie Sample,Example Molkerei,Operations Director,Dairy,120,Germany",
  "Kim Müller,Sample Werke,Operations Director,Dairy,900,Germany",
  "Sam Example,Test Keller,Sales Intern,,,Germany",
].join("\n");
const ranked = () => {
  const read = importCsv(FILE);
  if (!read.ok) throw new Error(read.error.kind);
  return rankLeads(read.leads, PROFILE).ranked;
};
const lead = (name: string) => ranked().find((r) => r.lead.person.fullName === name)!;

describe("a reason on each row of the list (issues 12, 22, 40)", () => {
  it("names what is missed and what the record does not say, and says when all matches", () => {
    expect(rowReason(lead("Jamie Sample").reasons)).toBe(UI.rowAll);
    expect(rowReason(lead("Kim Müller").reasons)).toBe("Misses: size");
    expect(rowReason(lead("Sam Example").reasons)).toBe("Misses: role, level · Unknown: industry, size");
  });

  it("says when a lead is new in its job, which orders the list", () => {
    expect(rowReason(lead("Jamie Sample").reasons, [{ kind: "newInRole", criterion: "role", fieldPath: "person.role", value: "2026-12" }])).toBe(`${UI.rowAll} · ${UI.rowNew}`);
  });
});

describe("what the profile asked for, beside each point missed (issue 41)", () => {
  it("is written for the points missed and no others", () => {
    expect(askedFor(lead("Jamie Sample").reasons, PROFILE)).toEqual([]);
    expect(askedFor(lead("Kim Müller").reasons, PROFILE)).toEqual(["You asked for company size: 51–200 people."]);
  });
});

describe("searching a long list (issue 72)", () => {
  const found = (search: string) => filterRows(tableRows(ranked()), { ...ALL_FILTER, search }).map((r) => r.item.lead.person.fullName);

  it("finds by part of a name or company, whatever the case and the dots over a letter", () => {
    expect(found("muller")).toEqual(["Kim Müller"]);
    expect(found(" test KELLER ")).toEqual(["Sam Example"]);
    expect(found("")).toHaveLength(3);
    expect(found("nobody")).toEqual([]);
  });
});
