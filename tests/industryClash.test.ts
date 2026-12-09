import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProfileForm } from "@/app/profile/ProfileForm";
import { UI } from "@/app/wording";
import { clashingIndustries, emptyForm, formToIcp, type ProfileForm as Form } from "@/lib/icp/form";
import { industryName } from "@/lib/leads/display";
import { rankLeads } from "@/lib/ranking/rank";
import { exampleLead } from "./helpers";

// An industry both wanted and "never sell to" (PF-6b): its leads are left out, so the confirm form says so. The search is not blocked.

const form = (change: Partial<Form>): Form => ({
  ...emptyForm(),
  sizeBands: ["201-500"],
  hqCountries: ["germany"],
  buyers: [{ role: "sales", levels: [] }],
  ...change,
});

const BOTH = form({ industries: ["banking", "insurance", "retail"], excludedIndustries: ["retail", "farming", "banking"] });

describe("industries in both lists", () => {
  it("are those chosen that are also never sold to, in the order chosen", () => {
    expect(clashingIndustries(BOTH)).toEqual(["banking", "retail"]);
  });

  it("are none when the lists share nothing", () => {
    expect(clashingIndustries(form({ industries: ["banking"], excludedIndustries: ["retail"] }))).toEqual([]);
    expect(clashingIndustries(emptyForm())).toEqual([]);
  });

  it('are none with "any industry": nothing is chosen then', () => {
    expect(clashingIndustries(form({ anyIndustry: true, industries: ["banking"], excludedIndustries: ["banking"] }))).toEqual([]);
  });

  it("do not block the search", () => {
    expect(formToIcp(BOTH).ok).toBe(true);
  });

  it("are left out of the results, as the warning says", () => {
    const read = formToIcp(BOTH);
    if (!read.ok) throw new Error("not a profile");
    const lead = exampleLead({ company: { ...exampleLead().company, industry: "banking" } });
    expect(rankLeads([lead], read.icp)).toMatchObject({ ranked: [], excluded: [{ lead }] });
  });
});

/** The markup of one field of the confirm form, found by its legend. */
function fields(value: Form) {
  const html = renderToStaticMarkup(createElement(ProfileForm, { proposal: null, industriesPicked: false, form: value, onChange: () => {} }));
  const field = (legend: string) => html.split("<fieldset").find((part) => part.includes(`>${legend}</legend>`))!;
  return { html, wanted: field(UI.profileIndustries), never: field(UI.excludedIndustries) };
}

const text = (markup: string) => markup.replaceAll("&#x27;", "'");
const warning = (industry: string) => `You chose ${industryName(industry)} and also 'never sell to' ${industryName(industry)}. Leads in ${industryName(industry)} will be left out.`;

describe("the warning in the confirm form", () => {
  it("is worded as the round asks", () => {
    expect(UI.industryClash.replaceAll("{industry}", "X")).toBe("You chose X and also 'never sell to' X. Leads in X will be left out.");
  });

  it("stands next to both fields, once for each shared industry", () => {
    const { wanted, never } = fields(BOTH);
    for (const field of [wanted, never]) {
      for (const industry of ["banking", "retail"]) expect(text(field).split(warning(industry))).toHaveLength(2);
      for (const industry of ["insurance", "farming"]) expect(text(field)).not.toContain(warning(industry));
    }
  });

  it("is absent when the lists share nothing", () => {
    expect(text(fields(form({ industries: ["banking"], excludedIndustries: ["retail"] })).html)).not.toContain("never sell to' ");
  });
});
