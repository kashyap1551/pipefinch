import { describe, expect, it } from "vitest";
import { leadSchema } from "@/lib/leads/types";
import {
  applyVerification,
  buildEmailFinderRequest,
  buildEmailVerifierRequest,
  emailFinderInput,
  parseEmailFinderResponse,
  parseEmailVerifierResponse,
  withEmail,
} from "@/lib/providers/hunter";
import { exampleLead, fixture } from "./helpers";

const KEY = "invented-not-a-key";
const PERSON = { firstName: "Jane", lastName: "Sample", domain: "kestrel.example.com" };

describe("Hunter: the Email Finder request", () => {
  it("asks the documented endpoint with name and domain, and the key in a header", () => {
    const request = buildEmailFinderRequest(PERSON, KEY);
    const url = new URL(request.url);
    expect(request.method).toBe("GET");
    expect(url.origin + url.pathname).toBe("https://api.hunter.io/v2/email-finder");
    expect(Object.fromEntries(url.searchParams)).toEqual({ domain: "kestrel.example.com", first_name: "Jane", last_name: "Sample" });
    expect(request.headers).toEqual({ "X-API-KEY": KEY });
    expect(request.url).not.toContain(KEY);
    expect(request.body).toBeUndefined();
  });

  it("encodes names safely and tidies the domain", () => {
    const url = new URL(buildEmailFinderRequest({ firstName: "Jürgen & Co", lastName: "O'Sample", domain: "https://www.Kestrel.example.com/x" }, KEY).url);
    expect(url.searchParams.get("first_name")).toBe("Jürgen & Co");
    expect(url.searchParams.get("domain")).toBe("kestrel.example.com");
  });

  it("refuses a missing key, name or domain before anything is spent", () => {
    expect(() => buildEmailFinderRequest(PERSON, "")).toThrow("API key");
    expect(() => buildEmailFinderRequest({ ...PERSON, firstName: " " }, KEY)).toThrow("first name");
    expect(() => buildEmailFinderRequest({ ...PERSON, lastName: "" }, KEY)).toThrow("last name");
    expect(() => buildEmailFinderRequest({ ...PERSON, domain: "nonsense" }, KEY)).toThrow("domain");
  });

  it("takes its input from a lead, or says it cannot", () => {
    expect(emailFinderInput(exampleLead())).toEqual(PERSON);
    expect(emailFinderInput(exampleLead({ company: { ...exampleLead().company, domain: null } }))).toBeNull();
    expect(emailFinderInput(exampleLead({ person: { ...exampleLead().person, lastName: null } }))).toBeNull();
  });
});

describe("Hunter: reading the Email Finder answer", () => {
  it("marks a valid address verified", () => {
    const result = parseEmailFinderResponse(200, fixture("hunter/finder-200-valid.json"));
    expect(result).toEqual({
      ok: true,
      email: { address: "jane.sample@example.com", status: "verified", source: "hunter" },
      score: 90,
      provenance: "found",
      verifiedOn: "2026-10-02",
    });
  });

  it("marks an accept-all address only guessed", () => {
    expect(parseEmailFinderResponse(200, fixture("hunter/finder-200-accept-all.json"))).toMatchObject({ ok: true, email: { status: "guessed" }, provenance: "inferred" });
  });

  it("never calls an address verified when the domain accepts everything", () => {
    const answer = fixture("hunter/finder-200-valid.json") as { data: Record<string, unknown> };
    answer.data.accept_all = true;
    expect(parseEmailFinderResponse(200, answer)).toMatchObject({ email: { status: "guessed" } });
  });

  it("reads verification unknown as unknown", () => {
    const answer = fixture("hunter/finder-200-valid.json") as { data: Record<string, unknown> };
    answer.data.verification = { date: null, status: "unknown" };
    expect(parseEmailFinderResponse(200, answer)).toMatchObject({ email: { status: "unknown" }, verifiedOn: null });
  });

  it("falls back to guessed for an inferred address with no verification, else unknown", () => {
    const answer = fixture("hunter/finder-200-valid.json") as { data: Record<string, unknown> };
    answer.data.verification = null;
    answer.data.provenance = "inferred";
    expect(parseEmailFinderResponse(200, answer)).toMatchObject({ email: { status: "guessed" } });
    answer.data.provenance = "something_new"; // the docs say more values may come
    expect(parseEmailFinderResponse(200, answer)).toMatchObject({ email: { status: "unknown" }, provenance: "something_new" });
  });

  it("says no match when no address came back", () => {
    expect(parseEmailFinderResponse(200, fixture("hunter/finder-200-no-email.json"))).toMatchObject({ ok: false, error: { provider: "hunter", kind: "no_match" } });
  });

  it("puts the address on a copy of the lead", () => {
    const lead = exampleLead();
    const updated = withEmail(lead, { address: "jane.sample@example.com", status: "verified", source: "hunter" });
    expect(updated.email?.address).toBe("jane.sample@example.com");
    expect(updated.source).toBe("demo");
    expect(lead).not.toHaveProperty("email");
    expect(leadSchema.safeParse(updated).success).toBe(true);
  });
});

describe("Hunter: the Email Verifier", () => {
  it("asks the documented endpoint", () => {
    const request = buildEmailVerifierRequest("jane.sample@example.com", KEY);
    const url = new URL(request.url);
    expect(url.origin + url.pathname).toBe("https://api.hunter.io/v2/email-verifier");
    expect(url.searchParams.get("email")).toBe("jane.sample@example.com");
    expect(request.headers).toEqual({ "X-API-KEY": KEY });
  });

  it("refuses what is not an address", () => {
    expect(() => buildEmailVerifierRequest("jane", KEY)).toThrow("email");
  });

  it.each([
    ["valid", "verified"],
    ["accept-all", "guessed"],
    ["webmail", "unknown"],
    ["unknown", "unknown"],
    ["invalid", null],
    ["disposable", null],
  ] as const)("maps %s to %s", (file, status) => {
    const result = parseEmailVerifierResponse(200, fixture(`hunter/verifier-200-${file}.json`));
    expect(result).toMatchObject({ ok: true, verdict: file.replace("-", "_"), status, address: "jane.sample@example.com" });
  });

  it("reads a status it does not know as unknown", () => {
    const answer = fixture("hunter/verifier-200-valid.json") as { data: Record<string, unknown> };
    answer.data.status = "brand_new";
    expect(parseEmailVerifierResponse(200, answer)).toMatchObject({ ok: true, status: "unknown" });
  });

  it("updates the status and keeps where the address came from", () => {
    const lead = exampleLead({ email: { address: "jane.sample@example.com", status: "unknown", source: "csv" } });
    expect(applyVerification(lead, { address: "jane.sample@example.com", status: "verified" }).email).toEqual({ address: "jane.sample@example.com", status: "verified", source: "csv" });
  });

  it("removes an address that cannot be used", () => {
    const lead = exampleLead({ email: { address: "jane.sample@example.com", status: "guessed", source: "hunter" } });
    expect(applyVerification(lead, { address: "jane.sample@example.com", status: null })).not.toHaveProperty("email");
  });

  it("leaves a lead alone when the answer is about another address", () => {
    const lead = exampleLead({ email: { address: "recruiter@example.org", status: "guessed", source: "hunter" } });
    expect(applyVerification(lead, { address: "jane.sample@example.com", status: null })).toEqual(lead);
  });

  it("says pending on 202 and try later on 222", () => {
    expect(parseEmailVerifierResponse(202, {})).toMatchObject({ ok: false, error: { kind: "pending", status: 202 } });
    expect(parseEmailVerifierResponse(222, {})).toMatchObject({ ok: false, error: { kind: "try_later", status: 222 } });
  });
});

describe("Hunter: errors", () => {
  const cases = [
    [400, "bad_request"],
    [401, "auth"],
    [403, "rate_limited"], // Hunter: 403 is the rate limit
    [429, "out_of_credits"], // Hunter: 429 is the usage limit
    [451, "legal_block"],
    [500, "server"],
  ] as const;

  it.each(cases)("maps %i to %s on both endpoints", (status, kind) => {
    for (const parse of [parseEmailFinderResponse, parseEmailVerifierResponse]) {
      expect(parse(status, fixture(`hunter/error-${status}.json`))).toMatchObject({ ok: false, error: { provider: "hunter", kind, status } });
    }
  });

  it("keeps the error id but not the details", () => {
    const result = parseEmailFinderResponse(451, { errors: [{ id: "claimed_email", code: 451, details: "about jane.sample@example.com" }] });
    expect(result).toMatchObject({ ok: false, error: { providerCode: "claimed_email" } });
    expect(JSON.stringify(result)).not.toContain("jane.sample");
  });

  it("maps 404 to no match", () => {
    expect(parseEmailFinderResponse(404, {})).toMatchObject({ ok: false, error: { kind: "no_match" } });
  });

  it("calls an unreadable success a bad response", () => {
    expect(parseEmailFinderResponse(200, "<html>")).toMatchObject({ ok: false, error: { kind: "bad_response" } });
    expect(parseEmailVerifierResponse(200, { data: {} })).toMatchObject({ ok: false, error: { kind: "bad_response" } });
  });
});
