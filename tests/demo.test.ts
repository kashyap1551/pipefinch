import { describe, expect, it } from "vitest";
import { DEMO_LEADS } from "@/lib/demo/leads";
import { leadSchema } from "@/lib/leads/types";
import { countryName, sizeName } from "@/lib/leads/display";

const companies = new Map(DEMO_LEADS.map((l) => [l.company.name, l.company]));

describe("the invented demo leads", () => {
  it("are 20 valid leads, all marked demo", () => {
    expect(DEMO_LEADS).toHaveLength(20);
    for (const lead of DEMO_LEADS) {
      expect(leadSchema.safeParse(lead).success, lead.person.fullName).toBe(true);
      expect(lead.source).toBe("demo");
    }
    expect(new Set(DEMO_LEADS.map((l) => l.person.fullName)).size).toBe(20);
  });

  it("work at 5 companies of different sizes, from about 10 to about 5,000 people", () => {
    expect(companies.size).toBe(5);
    expect([...companies.values()].map((c) => c.sizeRange).sort()).toEqual(["1-10", "1001-5000", "11-50", "201-500", "501-1000"]);
  });

  it("use only reserved example domains", () => {
    for (const lead of DEMO_LEADS) {
      expect(lead.company.domain).toMatch(/(^|\.)example\.(com|org|net)$/);
      for (const url of [lead.person.linkedinUrl, lead.company.linkedinUrl]) {
        if (url) expect(new URL(url).hostname).toMatch(/(^|\.)example\.(com|org|net)$/);
      }
      if (lead.email) expect(lead.email.address).toMatch(/@([a-z-]+\.)*example\.(com|org|net)$/);
    }
  });

  it("mix English and German job titles", () => {
    const titles = DEMO_LEADS.map((l) => l.person.jobTitle ?? "").join(" | ");
    expect(titles).toMatch(/Head of Sales/);
    expect(titles).toMatch(/Vertriebsleiter/);
    expect(titles).toMatch(/Geschäftsführer/);
  });

  it("include at least one lead that should be a weak fit", () => {
    expect(DEMO_LEADS.some((l) => l.person.levels.includes("training") || l.person.levels.includes("unpaid"))).toBe(true);
  });

  it("include gaps a real search would have", () => {
    expect(DEMO_LEADS.some((l) => !l.person.linkedinUrl)).toBe(true);
    expect(DEMO_LEADS.some((l) => !l.jobStartDate)).toBe(true);
  });
});

describe("showing values", () => {
  it("writes a country and a size for people", () => {
    expect(countryName("germany")).toBe("Germany");
    expect(countryName("united kingdom")).toBe("United Kingdom");
    expect(countryName(null)).toBe("Not stated");
    expect(sizeName("1001-5000")).toBe("1,001–5,000 people");
    expect(sizeName("1-10")).toBe("1–10 people");
    expect(sizeName("10001+")).toBe("10,001+ people");
    expect(sizeName(null)).toBe("Not stated");
  });
});
