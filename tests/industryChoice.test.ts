import { describe, expect, it, vi } from "vitest";
import { POST as profileRoute } from "@/app/api/profile/route";
import { DEFAULT_GROQ_MODEL } from "@/lib/ai/model";
import { TEST_BUSINESSES as EXAMPLES } from "@/lib/eval/businesses";
import { EVAL_CASES } from "@/lib/eval/cases";
import { emptyForm, formToIcp, proposalToForm, withPickedIndustries } from "@/lib/icp/form";
import { checkProposal, MAX_PROPOSED_INDUSTRIES, NOT_ENOUGH } from "@/lib/icp/proposal";
import { icpRequestHash } from "@/lib/icp/requestHash";
import { icpSchema, MAX_INDUSTRIES } from "@/lib/icp/types";
import type { Industry } from "@/lib/leads/vocab";
import { buildPdlSearchQuery, buildPdlSearchRequest } from "@/lib/providers/pdl";
import { reasonsFor } from "@/lib/ranking/rank";
import { exampleIcp, exampleLead } from "./helpers";

// Users choose industries themselves (PF-6a): up to five, an empty form without the AI, and picks made before the AI.

const FIVE: Industry[] = ["banking", "insurance", "retail", "utilities", "warehousing"];

const filled = () => ({ ...emptyForm(), industries: ["banking" as const], sizeBands: ["51-200" as const], hqCountries: ["germany" as const], buyers: [{ role: "sales" as const, levels: [] }] });

describe("up to five industries", () => {
  it("is five for the user and still three for the AI", () => {
    expect(MAX_INDUSTRIES).toBe(5);
    expect(MAX_PROPOSED_INDUSTRIES).toBe(3);
  });

  it("is accepted in a confirmed profile, and six are not", () => {
    expect(icpSchema.safeParse(exampleIcp({ industries: FIVE })).success).toBe(true);
    expect(icpSchema.safeParse(exampleIcp({ industries: [...FIVE, "farming"] })).success).toBe(false);
  });

  it("is accepted from the form", () => {
    const read = formToIcp({ ...filled(), industries: FIVE });
    expect(read.ok && read.icp.industries).toEqual(FIVE);
  });

  it("caps the AI's proposal at three", () => {
    const description = "We sell invented software to banks, insurers, shops, utilities and warehouses.";
    const nothing = { values: [], evidence: NOT_ENOUGH };
    const answer = { industries: { values: FIVE, evidence: "banks, insurers, shops" }, industries_note: "none", sizeBands: nothing, hqCountries: nothing, buyers: nothing, exclusions: nothing, notes: "" };
    expect(checkProposal(answer, description).proposal.industries.values).toEqual(FIVE.slice(0, 3));
  });

  it("goes to the data provider as one filter that any of the five meets", () => {
    const query = buildPdlSearchQuery(exampleIcp({ industries: FIVE }));
    expect(query.bool.must).toContainEqual({ terms: { job_company_industry: FIVE } });
    expect(query.bool.must).toHaveLength(4); // country, industry, size, buyers
  });

  it("asks for no more records than with fewer industries", () => {
    const body = (industries: Industry[]) => JSON.parse(buildPdlSearchRequest(exampleIcp({ industries }), "invented-not-a-key", { size: 5 }).body!);
    expect(body(FIVE).size).toBe(5);
    expect(body(FIVE.slice(0, 1)).size).toBe(5);
  });

  it("ranks the industry as met for each of the five, and not met for another", () => {
    const outcome = (industry: string) => reasonsFor(exampleLead({ company: { ...exampleLead().company, industry } }), exampleIcp({ industries: FIVE }))[0].outcome;
    for (const industry of FIVE) expect(outcome(industry), industry).toBe("met");
    expect(outcome("farming")).toBe("not met");
  });
});

describe("fill it in myself: the empty form", () => {
  it("has nothing chosen and does not accept any industry", () => {
    expect(emptyForm()).toEqual({ industries: [], anyIndustry: false, sizeBands: [], hqCountries: [], buyers: [], excludedIndustries: [] });
  });

  it("names every required field before a search", () => {
    expect(formToIcp(emptyForm())).toEqual({ ok: false, missing: ["industries", "sizeBands", "hqCountries", "buyers"] });
  });

  it("is a profile once filled", () => {
    expect(formToIcp(filled()).ok).toBe(true);
  });

  it("is a new form each time", () => {
    emptyForm().industries.push("banking");
    expect(emptyForm().industries).toEqual([]);
  });
});

describe("industries picked before the AI", () => {
  const proposed = () => proposalToForm(EXAMPLES[1].proposal);

  it("replace the AI's industries and leave everything else", () => {
    expect(withPickedIndustries(proposed(), ["banking", "retail"])).toEqual({ ...proposed(), industries: ["banking", "retail"] });
  });

  it("clear 'any industry'", () => {
    const any = proposalToForm(EXAMPLES[3].proposal);
    expect(any.anyIndustry).toBe(true);
    expect(withPickedIndustries(any, ["banking"])).toEqual({ ...any, anyIndustry: false, industries: ["banking"] });
  });

  it("change nothing when nothing was picked", () => {
    expect(withPickedIndustries(proposed(), [])).toEqual(proposed());
  });

  it("carry into the empty form", () => {
    expect(withPickedIndustries(emptyForm(), FIVE)).toEqual({ ...emptyForm(), industries: FIVE });
  });

  it("are copied, so that editing the form does not change the picks", () => {
    const picks: Industry[] = ["banking"];
    expect(withPickedIndustries(emptyForm(), picks).industries).not.toBe(picks);
  });
});

describe("the picks are not sent to the AI", () => {
  it("because the profile route takes the description and nothing else", async () => {
    vi.stubEnv("AI_ENABLED", "true"); // the network guard fails this test if anything is sent
    const body = JSON.stringify({ description: EXAMPLES[0].description, industries: ["banking"] });
    const response = await profileRoute(new Request("http://localhost/api/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body }));
    expect((await response.json()).error.kind).toBe("bad_request");
  });

  it("and the request itself is what it was before this round", () => {
    expect(icpRequestHash(EVAL_CASES.map((c) => c.description), DEFAULT_GROQ_MODEL)).toBe("4aee38700a");
    expect(icpRequestHash([EVAL_CASES[0].description], DEFAULT_GROQ_MODEL)).toBe("6d156bc977");
  });
});
