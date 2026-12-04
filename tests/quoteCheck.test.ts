import { describe, expect, it } from "vitest";
import { EXAMPLES } from "@/lib/demo/examples";
import { checkProposal, NOT_ENOUGH } from "@/lib/icp/proposal";

// The quote check at the ends of a quote (PF-5c): punctuation or quotation marks the model put there are not words.

const T3 = EXAMPLES[2].description;
const nothing = { values: [], evidence: NOT_ENOUGH };
const countries = (evidence: string) =>
  checkProposal({ industries: nothing, industries_note: "none", sizeBands: nothing, hqCountries: { values: ["germany"], evidence }, buyers: nothing, exclusions: nothing, notes: "" }, T3);

describe("a quote of the description", () => {
  it.each(["at plants in Germany, France, Italy and Spain.", "to automotive suppliers.", "at plants in Germany"])("is kept as given when it is there: %j", (evidence) => {
    const { proposal, unsupported, refused } = countries(evidence);
    expect(proposal.hqCountries).toEqual({ values: ["germany"], evidence });
    expect(unsupported).toEqual([]);
    expect(refused).toBeUndefined();
  });

  it.each([
    ["heads of quality and production.", "heads of quality and production"],
    ["automotive suppliers,", "automotive suppliers"],
    ["“automotive suppliers”", "automotive suppliers"],
    ["\"heads of quality and production.\"", "heads of quality and production"],
    ["„automotive suppliers“.", "automotive suppliers"],
    ["automotive suppliers…", "automotive suppliers"],
  ])("loses what the model put at its ends: %j", (evidence, kept) => {
    expect(countries(evidence).proposal.hqCountries).toEqual({ values: ["germany"], evidence: kept });
    expect(countries(evidence).unsupported).toEqual([]);
  });

  it.each([
    "heads of quality and sales.",
    "heads of quality, and production",
    "heads of quality ... plants",
    "automotive suppliers. Plants",
    "\"plants in Poland\"",
    ".",
    "\"\"",
    "\"not enough information\"",
  ])("is still refused when its words are not there: %j", (evidence) => {
    expect(countries(evidence)).toMatchObject({ proposal: { hqCountries: nothing }, unsupported: ["hqCountries"] });
  });

  it("is reported as the model wrote it when refused", () => {
    expect(countries("plants in Poland.").refused).toEqual([{ field: "hqCountries", quote: "plants in Poland." }]);
    expect(countries(NOT_ENOUGH).refused).toEqual([{ field: "hqCountries", quote: NOT_ENOUGH }]);
  });

  it("is reported short and on one line", () => {
    const [{ quote }] = countries(`invented\n${"x".repeat(900)}`).refused!;
    expect(quote).not.toContain("\n");
    expect(quote.length).toBeLessThanOrEqual(201);
  });
});
