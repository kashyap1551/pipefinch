import { describe, expect, it } from "vitest";
import { leadField, leadSchema } from "@/lib/leads/types";
import { PDL_DATA_INCLUDE, PDL_FIELD_MAP, PDL_MAX_SIZE, PDL_SEARCH_URL, buildPdlSearchQuery, buildPdlSearchRequest, parsePdlSearchResponse } from "@/lib/providers/pdl";
import { exampleIcp, fixture } from "./helpers";

const KEY = "invented-not-a-key";

function body(icp = exampleIcp(), size = 10) {
  return JSON.parse(buildPdlSearchRequest(icp, KEY, { size }).body!);
}

function success(path = "pdl/search-200.json") {
  const result = parsePdlSearchResponse(200, fixture(path));
  if (!result.ok) throw new Error(`expected success, got ${result.error.kind}`);
  return result;
}

describe("PDL: the search request", () => {
  it("posts JSON to the documented endpoint with the key in the header", () => {
    const request = buildPdlSearchRequest(exampleIcp(), KEY, { size: 10 });
    expect(PDL_SEARCH_URL).toBe("https://api.peopledatalabs.com/v5/person/search");
    expect(request.url).toBe(PDL_SEARCH_URL);
    expect(request.method).toBe("POST");
    expect(request.headers).toEqual({ "X-Api-Key": KEY, "Content-Type": "application/json" });
    expect(request.body).not.toContain(KEY);
  });

  it("refuses an empty key", () => {
    expect(() => buildPdlSearchRequest(exampleIcp(), "  ", { size: 10 })).toThrow("API key");
  });

  it("sends an Elasticsearch query object, never SQL", () => {
    expect(body()).toHaveProperty("query.bool.must");
    expect(body()).not.toHaveProperty("sql");
  });

  it("filters on the company HQ country, never on where the person lives", () => {
    const sent = body(exampleIcp({ hqCountries: ["germany", "austria"] }));
    expect(sent.query.bool.must).toContainEqual({ terms: { job_company_location_country: ["germany", "austria"] } });
    expect(JSON.stringify(sent.query)).not.toContain('"location_country"');
  });

  it("filters on industry and size", () => {
    expect(body().query.bool.must).toEqual(
      expect.arrayContaining([
        { terms: { job_company_industry: ["industrial automation", "logistics and supply chain"] } },
        { terms: { job_company_size: ["51-200", "201-500"] } },
      ]),
    );
  });

  it("accepts any one of the buyer roles, each with its own levels", () => {
    const icp = exampleIcp({
      buyers: [
        { role: "sales", levels: ["director", "vp"] },
        { role: "marketing", levels: [] },
      ],
    });
    expect(buildPdlSearchQuery(icp).bool.must).toContainEqual({
      bool: {
        should: [
          { bool: { must: [{ term: { job_title_role: "sales" } }, { terms: { job_title_levels: ["director", "vp"] } }] } },
          { bool: { must: [{ term: { job_title_role: "marketing" } }] } },
        ],
      },
    });
  });

  it("leaves out must_not when there is nothing to exclude", () => {
    expect(buildPdlSearchQuery(exampleIcp()).bool).not.toHaveProperty("must_not");
  });

  it("excludes company domains and industries", () => {
    const icp = exampleIcp({ exclusions: { companyDomains: ["https://www.Quarz.example.com/"], industries: ["staffing and recruiting"], titleKeywords: ["intern"] } });
    expect(buildPdlSearchQuery(icp).bool.must_not).toEqual([
      { terms: { job_company_website: ["quarz.example.com"] } },
      { terms: { job_company_industry: ["staffing and recruiting"] } },
    ]);
  });

  it("refuses an unconfirmed profile", () => {
    expect(() => buildPdlSearchQuery(exampleIcp({ hqCountries: [] }))).toThrow();
  });

  it("caps the number of records", () => {
    expect(PDL_MAX_SIZE).toBe(100);
    expect(body(exampleIcp(), 20).size).toBe(20);
    expect(body(exampleIcp(), 5000).size).toBe(100);
  });

  it("refuses a size that would ask for nothing or for part of a record", () => {
    for (const size of [0, -1, 1.5, Number.NaN]) expect(() => buildPdlSearchRequest(exampleIcp(), KEY, { size }), String(size)).toThrow("size");
  });

  it("asks only for the fields it keeps, in readable case", () => {
    const sent = body();
    expect(sent.titlecase).toBe(true);
    expect(sent.data_include).toBe(PDL_DATA_INCLUDE);
    const asked = PDL_DATA_INCLUDE.split(",");
    expect([...asked].sort()).toEqual([...new Set(Object.values(PDL_FIELD_MAP))].sort());
    for (const never of ["phone_numbers", "mobile_phone", "personal_emails", "location_country", "birth_date"]) expect(asked).not.toContain(never);
  });
});

describe("PDL: reading the answer", () => {
  it("returns valid leads, the total and the paging token", () => {
    const result = success();
    expect(result.total).toBe(57);
    expect(result.recordsReturned).toBe(4);
    expect(result.skipped).toBe(0);
    expect(result.scrollToken).toBe("000$0.000000");
    expect(result.leads).toHaveLength(4);
    for (const lead of result.leads) expect(leadSchema.safeParse(lead).success).toBe(true);
  });

  it("keeps where every value came from", () => {
    const raw = (fixture("pdl/search-200.json") as { data: Record<string, unknown>[] }).data[0];
    const lead = success().leads[0];
    expect(lead.source).toBe("pdl");
    expect(PDL_FIELD_MAP["company.hqCountry"]).toBe("job_company_location_country");
    for (const path of ["person.fullName", "person.firstName", "person.lastName", "person.jobTitle", "person.role", "company.name", "company.domain", "company.sizeRange", "company.industry", "company.hqCountry", "company.hqCity", "jobStartDate", "lastVerified"] as const) {
      expect(leadField(lead, path).value, path).toBe(raw[PDL_FIELD_MAP[path]!]);
    }
    expect(lead.person.levels).toEqual(["director"]);
    expect(lead.person.linkedinUrl).toBe("https://linkedin.example.com/in/jane-sample");
    expect(lead.company.linkedinUrl).toBe("https://linkedin.example.com/company/kestrel-sample-robotics");
  });

  it("takes the company's country when the person lives somewhere else", () => {
    const lead = success().leads[1];
    expect(lead.person.fullName).toBe("max muster");
    expect(lead.company.hqCountry).toBe("switzerland");
    expect(JSON.stringify(lead)).not.toContain("germany");
  });

  it("leaves out a LinkedIn address that is not there", () => {
    const lead = success().leads[2];
    expect(lead.person).not.toHaveProperty("linkedinUrl");
    expect(lead.person.levels).toEqual(["cxo", "owner"]);
    expect(lead.jobStartDate).toBe("2020");
  });

  it("says unknown, not a guess, for a missing size, role or date", () => {
    const lead = success().leads[3];
    expect(lead.company.sizeRange).toBeNull();
    expect(lead.person.role).toBeNull();
    expect(lead.person.levels).toEqual([]);
    expect(lead.company).not.toHaveProperty("hqCity");
    expect(lead).not.toHaveProperty("jobStartDate");
    expect(lead).not.toHaveProperty("lastVerified");
  });

  it("reads a locked work email (true or false) as no address", () => {
    for (const lead of success().leads) expect(lead).not.toHaveProperty("email");
  });

  it("keeps a work email that a paid plan returns, with status unknown", () => {
    const result = success("pdl/search-200-paid-email.json");
    expect(result.leads[0].email).toEqual({ address: "jane.sample@example.com", status: "unknown", source: "pdl" });
    expect(result.scrollToken).toBeNull();
  });

  it("brings title-cased answers back to the canonical values", () => {
    const answer = fixture("pdl/search-200.json") as { data: Record<string, unknown>[] };
    Object.assign(answer.data[0], {
      full_name: "Jane Sample",
      job_title_role: "Sales",
      job_title_levels: ["Director"],
      job_company_industry: "Industrial Automation",
      job_company_location_country: "Germany",
      job_company_website: "Kestrel.example.com",
    });
    const result = parsePdlSearchResponse(200, answer);
    if (!result.ok) throw new Error("expected success");
    expect(result.leads[0].person.fullName).toBe("Jane Sample");
    expect(result.leads[0].person.role).toBe("sales");
    expect(result.leads[0].person.levels).toEqual(["director"]);
    expect(result.leads[0].company).toMatchObject({ industry: "industrial automation", hqCountry: "germany", domain: "kestrel.example.com" });
  });

  it("reads a size it does not know as unknown", () => {
    const answer = fixture("pdl/search-200.json") as { data: Record<string, unknown>[] };
    answer.data[0].job_company_size = "42-43";
    const result = parsePdlSearchResponse(200, answer);
    if (!result.ok) throw new Error("expected success");
    expect(result.leads[0].company.sizeRange).toBeNull();
  });

  it("skips a record without a name or company, and still counts it as returned", () => {
    const answer = fixture("pdl/search-200.json") as { data: Record<string, unknown>[] };
    answer.data[0].full_name = null;
    answer.data[1].job_company_name = null;
    const result = parsePdlSearchResponse(200, answer);
    if (!result.ok) throw new Error("expected success");
    expect(result.leads).toHaveLength(2);
    expect(result.skipped).toBe(2);
    expect(result.recordsReturned).toBe(4); // each returned record costs a credit
  });

  it("accepts an empty result", () => {
    expect(parsePdlSearchResponse(200, { status: 200, data: [], total: 0 })).toEqual({ ok: true, leads: [], total: 0, recordsReturned: 0, skipped: 0, scrollToken: null });
  });
});

describe("PDL: errors", () => {
  const cases = [
    [400, "bad_request", "invalid_request_error"],
    [401, "auth", "authentication_error"],
    [402, "out_of_credits", "payment_required"],
    [404, "no_match", "not_found"],
    [429, "rate_limited", "rate_limit_error"],
    [500, "server", "api_error"],
  ] as const;

  it.each(cases)("maps %i to %s", (status, kind, code) => {
    const result = parsePdlSearchResponse(status, fixture(`pdl/error-${status}.json`));
    expect(result).toMatchObject({ ok: false, error: { provider: "pdl", kind, status, providerCode: code } });
    if (!result.ok) expect(result.error.message.length).toBeGreaterThan(20);
  });

  it("treats any 5xx as a server error, even with no readable body", () => {
    expect(parsePdlSearchResponse(503, "<html>")).toMatchObject({ ok: false, error: { kind: "server", status: 503 } });
  });

  it("does not repeat the provider's own message to the user", () => {
    const result = parsePdlSearchResponse(401, { status: 401, error: { type: "authentication_error", message: "key abc123 is wrong" } });
    expect(JSON.stringify(result)).not.toContain("abc123");
  });

  it("calls an unreadable success a bad response", () => {
    for (const answer of [null, "text", { status: 200 }, { status: 200, data: "none", total: 1 }]) {
      expect(parsePdlSearchResponse(200, answer)).toMatchObject({ ok: false, error: { kind: "bad_response" } });
    }
  });

  it("names an unexpected status unknown", () => {
    expect(parsePdlSearchResponse(418, {})).toMatchObject({ ok: false, error: { kind: "unknown", status: 418 } });
  });
});
