import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LeadCard } from "@/app/LeadCard";
import { importCsv } from "@/lib/csv/import";
import { DEMO_LEADS } from "@/lib/demo/leads";
import { emailLookupFor } from "@/lib/email/lookup";
import type { Lead } from "@/lib/leads/types";
import { buildEmailFinderRequest } from "@/lib/providers/hunter";
import { rankLeads } from "@/lib/ranking/rank";
import { APP_MESSAGES } from "@/lib/search/messages";
import { exampleIcp, exampleLead } from "./helpers";

// Every name here is invented.

function imported(fullName: string, website = "kestrel.example.com"): Lead {
  const result = importCsv(`Full Name,Company,Website\n"${fullName}",Kestrel Sample Robotics,${website}\n`);
  if (!result.ok || result.leads.length !== 1) throw new Error("the file should import one lead");
  return result.leads[0];
}

const needsNames = { offered: false, reason: "needs_two_names", message: APP_MESSAGES.lookup_needs_two_names };
const needsDomain = { offered: false, reason: "needs_company_domain", message: APP_MESSAGES.lookup_needs_domain };

describe("the names for an email lookup", () => {
  it.each([
    ["Jane Sample", "Jane", "Sample"],
    ["  Jane    Sample  ", "Jane", "Sample"],
    ["Anna-Lena Müller-Beispiel", "Anna-Lena", "Müller-Beispiel"],
    ["Zoë O’Sample", "Zoë", "O’Sample"],
    ["max muster", "max", "muster"],
  ])("splits an imported full name of exactly two words: %j", (fullName, firstName, lastName) => {
    expect(emailLookupFor(imported(fullName))).toEqual({ offered: true, pick: { firstName, lastName, domain: "kestrel.example.com" } });
  });

  it.each(["Jane", "Jane van Sample", "Jane Q. Sample", "Sample, Jane", "Dr. Sample", "Dr Sample", "Frau Beispiel", "J. Sample", "Jane Sample (Sales)", "Jane 2", "Jane & Max"])(
    "does not offer the lookup for %j",
    (fullName) => {
      expect(emailLookupFor(imported(fullName))).toEqual(needsNames);
    },
  );

  it("leaves the record as the file wrote it", () => {
    const lead = imported("Jane Sample");
    emailLookupFor(lead);
    expect(lead.person).toMatchObject({ fullName: "Jane Sample", firstName: null, lastName: null });
  });

  it("uses first and last name as the record has them, whatever the full name looks like", () => {
    const lead = exampleLead({ person: { ...exampleLead().person, fullName: "Dr. Jane van Sample", firstName: "Jane", lastName: "van Sample" } });
    expect(emailLookupFor(lead)).toEqual({ offered: true, pick: { firstName: "Jane", lastName: "van Sample", domain: "kestrel.example.com" } });
  });

  it("does not fill in half a name", () => {
    const lead = { ...imported("Jane Sample"), person: { ...imported("Jane Sample").person, firstName: "Jane" } };
    expect(emailLookupFor(lead)).toEqual(needsNames);
  });

  it.each(["pdl", "demo", "hunter"] as const)("does not split a full name from %s", (source) => {
    const lead = { ...imported("Jane Sample"), source };
    expect(emailLookupFor(lead)).toEqual(needsNames);
  });

  it("is not offered without the company's web address", () => {
    expect(emailLookupFor(imported("Jane Sample", ""))).toEqual(needsDomain);
  });

  it("gives what the Email Finder takes", () => {
    const lookup = emailLookupFor(imported("Jane Sample"));
    if (!lookup.offered) throw new Error("should be offered");
    expect(buildEmailFinderRequest(lookup.pick, "invented-key").url).toContain("domain=kestrel.example.com&first_name=Jane&last_name=Sample");
  });

  it("is offered for every demo lead", () => {
    for (const lead of DEMO_LEADS) expect(emailLookupFor(lead).offered, lead.person.fullName).toBe(true);
  });
});

describe("saying why there is no lookup", () => {
  const card = (lead: Lead) => renderToStaticMarkup(createElement(LeadCard, { ranked: rankLeads([lead], exampleIcp()).ranked[0] }));
  const escaped = (text: string) => text.replaceAll("'", "&#x27;");

  it("says it on the lead's card", () => {
    expect(card(imported("Jane van Sample"))).toContain(escaped(APP_MESSAGES.lookup_needs_two_names));
    expect(card(imported("Jane Sample", ""))).toContain(escaped(APP_MESSAGES.lookup_needs_domain));
  });

  it("says nothing when the lookup can be offered", () => {
    expect(card(imported("Jane Sample"))).not.toContain("No email lookup");
  });
});
