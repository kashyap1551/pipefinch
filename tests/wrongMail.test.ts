import { describe, expect, it } from "vitest";
import { CONTACT } from "@/app/privacy/text";
import { reasonCodes, WRONG_CHOICES, wrongMailto, whereInList } from "@/app/results/wrongMail";
import { rankLeads } from "@/lib/ranking/rank";
import { leadKey } from "@/lib/workspace/store";
import { exampleIcp, exampleLead } from "./helpers";

// PF-47 part C: "This is wrong" is a mailto: link. These tests are about what stands in it.

const lead = exampleLead({ email: { address: "jane.sample@example.com", status: "verified", source: "hunter" } });
const [item] = rankLeads([lead], exampleIcp()).ranked;

/** The parts of a mailto: address, decoded as RFC 6068 writes them. */
function read(href: string) {
  const [to, query] = href.slice("mailto:".length).split("?");
  const parts = Object.fromEntries(query.split("&").map((pair) => pair.split("=").map(decodeURIComponent)));
  return { to, query, ...parts } as { to: string; query: string; subject: string; body: string };
}

describe("the choices", () => {
  it("are the five of the round file", () => {
    expect(WRONG_CHOICES).toEqual(["The company is not a fit", "The person is not the right contact", "The reason given is wrong", "The email draft is wrong", "Something else"]);
  });
});

describe("the reason codes", () => {
  it("say each point and how it came out, and hold no value of the record", () => {
    expect(reasonCodes(item)).toEqual(["industry=met", "size=met", "hqCountry=met", "role=met", "level=met"]);
    const [other] = rankLeads(
      [exampleLead({ person: { ...lead.person, role: null, levels: [], jobTitle: "Head of Sales" }, company: { ...lead.company, hqCountry: null, sizeRange: "1-10" } })],
      exampleIcp(),
    ).ranked;
    expect(reasonCodes(other)).toEqual(["industry=met", "size=not-met", "hqCountry=no-evidence", "role=met(from-job-title)", "level=met(from-job-title)"]);
  });

  it("name the notes by their kind", () => {
    expect(reasonCodes({ ...item, notes: [{ kind: "newInRole", fieldPath: "jobStartDate", value: "2026-11" }] })).toContain("note=newInRole");
  });
});

describe("where the lead stands", () => {
  const items = rankLeads([exampleLead(), exampleLead({ person: { ...lead.person, fullName: "Alex Sample" }, company: { ...lead.company, name: "Sample Freight Co." } })], exampleIcp()).ranked;

  it("is its place in the ranking, counted from 1", () => {
    expect(whereInList(items, leadKey(items[1].lead))).toEqual({ position: 2, total: 2, codes: reasonCodes(items[1]) });
  });

  it("is not known when the list no longer holds the lead", () => {
    expect(whereInList(items, "Nobody|Nowhere")).toEqual({});
    expect(whereInList(undefined, leadKey(items[0].lead))).toEqual({});
  });
});

describe("the mailto: link", () => {
  const where = { position: 3, total: 8, codes: ["industry=met", "size=not-met"] };

  it("goes to the contact address, with the subject and the four lines of the body", () => {
    const { to, subject, body } = read(wrongMailto({ choice: "The reason given is wrong", note: "  The size is out of date.  ", ...where }));
    expect(to).toBe(CONTACT);
    expect(subject).toBe("Pipefinch: this is wrong");
    expect(body).toBe("What is wrong: The reason given is wrong\r\nNote: The size is out of date.\r\nPosition in the list: 3 of 8\r\nReason codes: industry=met, size=not-met");
  });

  it("says so when there is no note, or the lead's place is not known", () => {
    const { body } = read(wrongMailto({ choice: "Something else", note: "   " }));
    expect(body).toBe("What is wrong: Something else\r\nNote: none\r\nPosition in the list: not known\r\nReason codes: not known");
  });

  it("encodes what was typed: nothing in a note can add an address or a field of its own", () => {
    const note = "A & B? 100% + 1 = #2 $& $$ “quoted” ä\nnext line\r\nlast &cc=recruiter@example.org";
    const href = wrongMailto({ choice: "Something else", note, ...where });
    const { query, body } = read(href);
    expect(query.split("&").map((pair) => pair.split("=")[0])).toEqual(["subject", "body"]);
    expect(query).not.toMatch(/[ +#@\n\r]/);
    expect(query).toContain("%0D%0A"); // RFC 6068: a line break in the body is %0D%0A
    expect(body).toContain("Note: A & B? 100% + 1 = #2 $& $$ “quoted” ä\r\nnext line\r\nlast &cc=recruiter@example.org\r\nPosition");
  });

  it("does not break on half a character", () => {
    expect(read(wrongMailto({ choice: "Something else", note: "cut \ud83d" })).body).toContain("Note: cut �");
  });

  it("holds no name, company or address of the lead", () => {
    const href = decodeURIComponent(wrongMailto({ choice: "The company is not a fit", note: "", ...whereInList([item], leadKey(item.lead)) }));
    for (const value of ["Jane", "Sample", "Kestrel", "kestrel", "example.com", "Head of Sales", "germany", "industrial"]) expect(href.replace(CONTACT, ""), value).not.toContain(value);
  });
});
