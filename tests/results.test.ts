import { describe, expect, it } from "vitest";
import { ACCESS_HEADER, accessHeaders } from "@/lib/access/header";
import { ACCESS_HEADER as SERVER_HEADER } from "@/lib/api/http";
import { decodeCsv } from "@/lib/csv/decode";
import { demoEmail } from "@/lib/demo/emails";
import { EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { DEMO_LEADS } from "@/lib/demo/leads";
import { DRAFT_MESSAGES } from "@/lib/email/draftMessages";
import { leadForDraft } from "@/lib/email/draftRequest";
import { DRAFT_FIELDS, factValue } from "@/lib/email/draftTypes";
import { draftView } from "@/lib/email/draftView";
import { templateDraft } from "@/lib/email/template";
import { linkedInOf, openableLinkedIn } from "@/lib/leads/linkedin";
import { leadSchema, type Lead, type LeadEmail } from "@/lib/leads/types";
import { rankLeads } from "@/lib/ranking/rank";
import { exportRows, leadId } from "@/lib/results/rows";
import { exampleIcp } from "./helpers";

// The logic behind the working screens. Every record here is invented.

const ALL_DEMO = [...DEMO_LEADS, ...Object.values(EXAMPLE_LEADS).flat()];
const jane: Lead = {
  person: { fullName: "Jane Sample", firstName: "Jane", lastName: "Sample", jobTitle: "Head of Sales", role: "sales", levels: ["director"], linkedinUrl: "https://linkedin.example.com/in/demo-jane-sample" },
  company: { name: "Kestrel Sample Robotics", domain: "kestrel.example.com", sizeRange: "201-500", industry: "industrial automation", hqCountry: "germany", hqCity: "munich", linkedinUrl: "https://linkedin.example.com/company/demo-kestrel" },
  jobStartDate: "2024-03",
  lastVerified: "2026-11",
  email: { address: "jane.sample@example.com", status: "verified", source: "demo" },
  source: "demo",
};

describe("invented email results for demo leads", () => {
  const results = ALL_DEMO.map((lead) => ({ lead, result: demoEmail(lead) }));

  it("are the same every time", () => {
    expect(ALL_DEMO.map(demoEmail)).toEqual(results.map((r) => r.result));
  });

  it("show all three outcomes: verified, guessed and nothing found", () => {
    const outcomes = new Set(results.map((r) => (r.result?.found ? r.result.email.status : "none")));
    expect([...outcomes].sort()).toEqual(["guessed", "none", "verified"]);
  });

  it("only ever use the company's own example domain, and say they are demo", () => {
    for (const { lead, result } of results) {
      if (!result?.found) continue;
      expect(result.email.source).toBe("demo");
      expect(result.email.address.split("@")[1]).toBe(lead.company.domain);
      expect(result.email.address).toMatch(/^[a-z.-]+@[a-z-]+\.example\.(com|org|net)$/);
    }
  });

  it.each(["csv", "pdl", "hunter"] as const)("are never made up for a lead from %s", (source) => {
    expect(demoEmail({ ...jane, email: undefined, source })).toBeNull();
  });
});

describe("opening a LinkedIn profile", () => {
  const at = (linkedinUrl: string | undefined, source: Lead["source"] = "csv"): Lead => ({ ...jane, person: { ...jane.person, linkedinUrl }, source });

  it.each(["https://linkedin.com/in/demo-nobody", "https://www.linkedin.com/in/demo-nobody", "https://de.linkedin.com/in/demo-nobody"])("offers %s", (url) => {
    expect(openableLinkedIn(at(url))).toBe(url);
  });

  it.each([undefined, "http://www.linkedin.com/in/demo-nobody", "javascript:alert(1)", "https://example.com/in/demo-nobody", "https://linkedin.com.example.com/in/demo-nobody", "https://notlinkedin.example.com/x"])(
    "offers nothing for %s",
    (url) => {
      expect(openableLinkedIn(at(url))).toBeNull();
    },
  );

  it("offers a demo lead's invented profile address, and only for a demo lead", () => {
    expect(openableLinkedIn(jane)).toBe(jane.person.linkedinUrl);
    expect(openableLinkedIn(at(jane.person.linkedinUrl, "csv"))).toBeNull();
  });

  // The invented address does not load, so a lead's panel shows words in its place (PF-9).
  it("shows a demo lead's address as invented, never as a link", () => {
    expect(linkedInOf(jane)).toEqual({ kind: "invented" });
    for (const lead of ALL_DEMO.filter((l) => l.person.linkedinUrl)) expect(linkedInOf(lead), lead.person.fullName).toEqual({ kind: "invented" });
  });

  it.each(["csv", "pdl"] as const)("keeps the link of a real lead (%s)", (source) => {
    expect(linkedInOf(at("https://www.linkedin.com/in/demo-nobody", source))).toEqual({ kind: "link", href: "https://www.linkedin.com/in/demo-nobody" });
  });

  it("shows nothing where there is no address that may be opened", () => {
    expect(linkedInOf(at(undefined, "demo"))).toBeNull();
    expect(linkedInOf(at("https://example.com/in/demo-nobody", "demo"))).toBeNull();
    expect(linkedInOf(at(jane.person.linkedinUrl, "csv"))).toBeNull();
  });
});

describe("reading the bytes of a CSV file", () => {
  const bytes = (...values: number[]) => new Uint8Array(values);

  it("reads UTF-8", () => {
    expect(decodeCsv(new TextEncoder().encode("Name,Firma\nJürgen Muster,Bäckerei Beispiel"))).toBe("Name,Firma\nJürgen Muster,Bäckerei Beispiel");
  });

  it("reads the older Western European encoding German Excel writes, when the file is not UTF-8", () => {
    expect(decodeCsv(bytes(0x4d, 0xfc, 0x6c, 0x2c, 0x47, 0x72, 0xf6, 0xdf, 0x65))).toBe("Mül,Größe");
  });
});

describe("what a draft request carries", () => {
  const sent = leadForDraft(jane);

  it("is still a lead record, with every field a draft may use", () => {
    expect(leadSchema.safeParse(sent).success).toBe(true);
    for (const field of DRAFT_FIELDS) expect(factValue(sent, field), field).toBe(factValue(jane, field));
  });

  it("leaves out the email address, profile links, web address and dates", () => {
    for (const absent of ["@example", "linkedin", "kestrel.example.com", "2024-03", "2026-11"]) expect(JSON.stringify(sent), absent).not.toContain(absent);
  });
});

describe("what the draft panel shows", () => {
  const draft = { subject: "A subject", body: "A body.", factsUsed: [] };

  it("is the AI's draft when it passed", () => {
    expect(draftView({ ok: true, source: "ai", draft }, jane, "en")).toEqual({ source: "ai", draft });
  });

  it("is the template, with the reason, when no AI was used", () => {
    expect(draftView({ ok: true, source: "template", why: "no_access", draft }, jane, "en")).toEqual({ source: "template", why: "no_access", draft });
  });

  it.each(["rejected", "daily_cap", "request"])("is the template made here, with the problem, after an error (%s)", (kind) => {
    const message = `${DRAFT_MESSAGES.rejected} invented`;
    expect(draftView({ ok: false, error: { kind, message } }, jane, "de")).toEqual({ source: "template", problem: message, draft: templateDraft(jane, "de") });
  });
});

describe("the rows of a download", () => {
  const { ranked } = rankLeads([...EXAMPLE_LEADS.DE], exampleIcp());
  const ids = ranked.map(leadId);
  const found: LeadEmail = { address: "ida.beispiel@example.com", status: "guessed", source: "demo" };

  it("gives every lead its own id, even two identical records", () => {
    expect(new Set(ids).size).toBe(ids.length);
    const twice = rankLeads([jane, jane], exampleIcp()).ranked.map(leadId);
    expect(new Set(twice).size).toBe(2);
  });

  it("are the picked leads in the order of the list, with fit, reasons and the email found", () => {
    const rows = exportRows(ranked, new Set([ids[3], ids[0]]), { [ids[3]]: found });
    // PF-35: a row also carries the lead's notes (how a point was met, "new in role") when it has any; ranked[0] is new in role.
    expect(ranked[0].notes).toBeDefined();
    expect(rows).toEqual([
      { lead: ranked[0].lead, fit: ranked[0].fit, reasons: ranked[0].reasons, notes: ranked[0].notes },
      { lead: { ...ranked[3].lead, email: found }, fit: ranked[3].fit, reasons: ranked[3].reasons, ...(ranked[3].notes ? { notes: ranked[3].notes } : {}) },
    ]);
  });

  it("are none when nothing is picked", () => {
    expect(exportRows(ranked, new Set(), {})).toEqual([]);
  });
});

describe("the owner's code on a request from the page", () => {
  it("goes in the header the server reads", () => {
    expect(SERVER_HEADER).toBe(ACCESS_HEADER);
    expect(accessHeaders("  invented-access-code-long ")).toEqual({ [ACCESS_HEADER]: "invented-access-code-long" });
  });

  it("is left out when the field is empty", () => {
    expect(accessHeaders("   ")).toEqual({});
  });

  it("can always be sent, so a wrong one is answered as wrong and not as a broken connection", () => {
    const value = accessHeaders("Zugangscode-ü-€")[ACCESS_HEADER];
    expect(() => new Headers({ [ACCESS_HEADER]: value })).not.toThrow();
  });
});
