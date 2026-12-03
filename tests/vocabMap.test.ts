import { describe, expect, it } from "vitest";
import { COUNTRY_ALIASES, INDUSTRY_ALIASES, mapCountry, mapIndustry } from "@/lib/leads/vocabMap";
import { COUNTRIES, INDUSTRIES } from "@/lib/leads/vocab";

// The AI writes industries and countries as plain text; these two functions turn that text into a value on our lists, or nothing.

describe("a country as written", () => {
  it("is the value on our list, whatever the capitals and the space around it", () => {
    for (const country of COUNTRIES) expect(mapCountry(`  ${country.toUpperCase()}  `), country).toBe(country);
  });

  it.each([
    ["UK", "united kingdom"],
    ["Deutschland", "germany"],
    ["Österreich", "austria"],
    ["Schweiz", "switzerland"],
    ["Great Britain", "united kingdom"],
    ["the Netherlands", "netherlands"],
    ["USA", "united states"],
    ["Czech Republic", "czechia"],
  ])("reads %j as %s", (written, value) => {
    expect(mapCountry(written)).toBe(value);
  });

  it.each(["Atlantis", "DACH", "Europe", "german", "germany and austria", "", "   "])("maps %j to nothing", (written) => {
    expect(mapCountry(written)).toBeNull();
  });
});

describe("an industry as written", () => {
  it("is the value on our list, whatever the capitals and the space around it", () => {
    for (const industry of INDUSTRIES) expect(mapIndustry(` ${industry.toUpperCase()} `), industry).toBe(industry);
  });

  it.each([
    ["IT services", "information technology and services"],
    ["software", "computer software"],
    ["Logistics", "logistics and supply chain"],
    ["food and beverages", "food & beverages"],
    ["healthcare", "hospital & health care"],
    ["staffing", "staffing and recruiting"],
  ])("reads %j as %s", (written, value) => {
    expect(mapIndustry(written)).toBe(value);
  });

  it.each(["robots", "manufacturing", "IT", "any industry", "logistics firms", ""])("maps %j to nothing", (written) => {
    expect(mapIndustry(written)).toBeNull();
  });
});

describe("the alias tables", () => {
  it.each([
    ["countries", COUNTRY_ALIASES, COUNTRIES],
    ["industries", INDUSTRY_ALIASES, INDUSTRIES],
  ])("%s: every alias is lowercase, points at a value on the list and is not itself on it", (_, aliases, vocabulary) => {
    expect(Object.keys(aliases).length).toBeGreaterThan(0);
    for (const [alias, value] of Object.entries(aliases)) {
      expect(alias).toBe(alias.trim().toLowerCase());
      expect(vocabulary as readonly string[], alias).toContain(value);
      expect(vocabulary as readonly string[], alias).not.toContain(alias);
    }
  });

  it("knows nothing about names every object has", () => {
    expect(mapCountry("constructor")).toBeNull();
    expect(mapIndustry("toString")).toBeNull();
  });
});
