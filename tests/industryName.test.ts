import { describe, expect, it } from "vitest";
import { industryName } from "@/lib/leads/display";
import { INDUSTRIES } from "@/lib/leads/vocab";

// PF-68: an industry as people write it. The lists keep the provider's values (lower case, with slashes); the screens show these.

describe("an industry as people write it", () => {
  it("has a capital and turns slashes into words", () => {
    expect(industryName("transportation/trucking/railroad")).toBe("Transportation, trucking and railroad");
    expect(industryName("logistics and supply chain")).toBe("Logistics and supply chain");
    expect(industryName("airlines/aviation")).toBe("Airlines and aviation");
    expect(industryName("electrical/electronic manufacturing")).toBe("Electrical and electronic manufacturing");
    expect(industryName("computer software")).toBe("Computer software");
  });

  it("leaves the words the list itself spells with a sign", () => {
    expect(industryName("apparel & fashion")).toBe("Apparel & fashion");
    expect(industryName("glass, ceramics & concrete")).toBe("Glass, ceramics & concrete");
    expect(industryName("e-learning")).toBe("E-learning");
  });

  it("leaves a name that is not on the list readable too", () => {
    expect(industryName("invented industry")).toBe("Invented industry");
    expect(industryName("")).toBe("");
  });

  it("writes every industry of the list without a slash, from a capital", () => {
    for (const industry of INDUSTRIES) {
      const shown = industryName(industry);
      expect(shown, industry).not.toContain("/");
      expect(shown, industry).toMatch(/^\p{Lu}/u);
      expect(shown.toLowerCase().replace(/,? and /g, " ").replace(/, /g, " "), industry).toBe(industry.replace(/\//g, " ").replace(/,? and /g, " ").replace(/, /g, " "));
    }
  });

  it("keeps two industries apart: no two of the list read the same", () => {
    expect(new Set(INDUSTRIES.map(industryName)).size).toBe(INDUSTRIES.length);
  });
});
