import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProfileFacts } from "@/app/ProfileSummary";
import { buyerLine, buyerName, levelName } from "@/app/profile/buyerNames";
import { BUYER_CHOICES, LEVEL_CHOICES, NO_ROLE, RETIRED_LEVELS } from "@/lib/icp/pickers";
import type { Icp } from "@/lib/icp/types";

// PF-50 B.1: the profile on the Leads page writes departments and levels as the form does, from one shared place.

describe("the names of buyers", () => {
  it("writes every department the form offers", () => {
    expect(BUYER_CHOICES.map((choice) => buyerName(choice === NO_ROLE ? null : choice))).toEqual([
      "Any role (owners and top managers)",
      "Advisory",
      "Analyst",
      "Creative",
      "Education",
      "Engineering",
      "Finance",
      "Fulfillment",
      "Health",
      "Hospitality",
      "Human resources",
      "Legal",
      "Manufacturing",
      "Marketing",
      "Operations",
      "Partnerships",
      "Product",
      "Professional service",
      "Public service",
      "Research",
      "Sales",
      "Sales engineering",
      "Support",
      "Trade",
      "Unemployed",
    ]);
  });

  it("writes every level the form offers, and the two a saved profile may still hold", () => {
    expect(LEVEL_CHOICES.map(levelName)).toEqual(["Owner", "C-level", "VP", "Director", "Manager", "Partner", "Senior", "Entry level"]);
    expect(RETIRED_LEVELS.map(levelName)).toEqual(["Trainee", "Unpaid role"]);
  });

  it("writes one buyer as a line, the levels in the order the profile holds them", () => {
    expect(buyerLine({ role: "operations", levels: ["director", "vp"] })).toBe("Operations: Director, VP");
    expect(buyerLine({ role: "human_resources", levels: [] })).toBe("Human resources: any level");
    expect(buyerLine({ role: null, levels: ["owner", "cxo"] })).toBe("Any role (owners and top managers): Owner, C-level");
  });

  it("is what the profile on the Leads page shows: no code a person would not write", () => {
    const icp: Icp = {
      industries: ["logistics and supply chain"],
      sizeBands: ["201-500"],
      hqCountries: ["united states"],
      buyers: [
        { role: "operations", levels: ["director", "vp"] },
        { role: "sales_engineering", levels: ["cxo"] },
      ],
      exclusions: { companyDomains: [], industries: [], titleKeywords: [] },
    };
    const html = renderToStaticMarkup(createElement(ProfileFacts, { icp, className: "" }));
    expect(html).toContain("Operations: Director, VP · Sales engineering: C-level");
    expect(html).not.toMatch(/operations:|sales_engineering|cxo|\bvp\b/);
  });
});
