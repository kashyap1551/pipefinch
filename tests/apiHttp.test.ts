import { describe, expect, it } from "vitest";
import { z } from "zod";
import { clientOf } from "@/lib/access/tries";
import { accessRefusal, answer, readBody, refusal } from "@/lib/api/http";
import { draftError, DRAFT_MESSAGES } from "@/lib/email/draftMessages";
import { PROFILE_MESSAGES } from "@/lib/icp/messages";
import { PROVIDER_MESSAGES } from "@/lib/providers/messages";
import { RESEARCH_MESSAGES } from "@/lib/research/messages";
import { APP_MESSAGES } from "@/lib/search/messages";

// PF-81, paths 3, 4 and 5 of the ten (docs/rounds/PF-81-report.md): what every route says on the way out and reads on the way in.
// Each route's own tests only reach the statuses of that route.

describe("the status of an answer that refuses", () => {
  // One line for every kind of error any service can give. A new kind fails here until its status is chosen on purpose: left alone,
  // it would be sent as 502, "the other side's fault".
  const STATUS: Record<string, number> = {
    bad_request: 400,
    needs_description: 400,
    access: 401,
    auth: 401,
    out_of_credits: 402,
    own_keys_off: 403,
    no_match: 404,
    legal_block: 451,
    rejected: 422,
    no_website: 422,
    site_unreadable: 422,
    site_forbids: 422,
    site_empty: 422,
    too_many_tries: 429,
    daily_cap: 429,
    rate_limited: 429,
    not_set_up: 503,
    data_off: 503,
    ai_off: 503,
    pending: 503,
    try_later: 503,
    // The other side failed: a provider's server, the network, an answer we could not read, a cause we do not know.
    server: 502,
    unreachable: 502,
    bad_response: 502,
    unknown: 502,
  };
  const kinds = [...new Set([...Object.keys(PROVIDER_MESSAGES.pdl), ...Object.keys(PROVIDER_MESSAGES.hunter), ...Object.keys(RESEARCH_MESSAGES), ...Object.keys(PROFILE_MESSAGES), ...Object.keys(DRAFT_MESSAGES), "too_many_tries", "access"])];

  it.each(kinds)("gives the kind %s the status that was chosen for it", (kind) => {
    expect(STATUS, `${kind} has no chosen status`).toHaveProperty(kind);
    expect(refusal({ kind, message: "An invented sentence." }).status).toBe(STATUS[kind]);
  });

  it("calls a kind it does not know the other side's fault", () => {
    expect(refusal({ kind: "invented_kind", message: "An invented sentence." }).status).toBe(502);
  });

  it("sends the kind and the sentence and nothing else, and asks nobody to keep it", async () => {
    const response = refusal({ kind: "unknown", message: "An invented sentence.", providerCode: "invented", detail: "Quollbrisket invented-secret" } as { kind: string; message: string });
    expect(await response.json()).toEqual({ ok: false, error: { kind: "unknown", message: "An invented sentence." } });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(answer({ ok: true }).headers.get("cache-control")).toBe("no-store");
  });

  it("answers a wrong code with 401 and a locked client with 429, and lets the rest go on", async () => {
    const wrong = accessRefusal("wrong");
    expect(wrong?.status).toBe(401);
    expect(((await wrong?.json()) as { error: { message: string } }).error.message).toBe(APP_MESSAGES.wrong_access_code);
    const locked = accessRefusal("locked");
    expect(locked?.status).toBe(429);
    expect(((await locked?.json()) as { error: { message: string } }).error.message).toBe(APP_MESSAGES.too_many_tries);
    expect([accessRefusal("granted"), accessRefusal("none")]).toEqual([null, null]);
  });

  it("is the sentence of the draft's own table that goes out", async () => {
    expect(((await refusal(draftError("daily_cap")).json()) as { error: { message: string } }).error.message).toBe(DRAFT_MESSAGES.daily_cap);
  });
});

describe("reading what a visitor sent", () => {
  const schema = z.strictObject({ name: z.string() });
  const request = (body: BodyInit | null) => new Request("http://localhost/api/invented", { method: "POST", body });

  it("returns the body when it is JSON of the expected shape", async () => {
    expect(await readBody(request(JSON.stringify({ name: "Jane Sample" })), schema)).toEqual({ name: "Jane Sample" });
  });

  it.each([
    ["nothing", null],
    ["text that is not JSON", "not json {"],
    ["a list", "[]"],
    ["the word null", "null"],
    ["the wrong shape", JSON.stringify({ name: 7 })],
    ["a field too many", JSON.stringify({ name: "Jane Sample", extra: true })],
  ])("answers null for %s, and does not throw", async (_what, body) => {
    expect(await readBody(request(body), schema)).toBeNull();
  });
});

describe("who is asking", () => {
  const headers = (values: Record<string, string>) => new Headers(values);

  it("takes the first address of x-forwarded-for, which the host sets", () => {
    expect(clientOf(headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1, 10.0.0.2" }))).toBe("203.0.113.7");
    expect(clientOf(headers({ "x-forwarded-for": "  203.0.113.7  " }))).toBe("203.0.113.7");
  });

  it("falls back to x-real-ip, and then to one shared name", () => {
    expect(clientOf(headers({ "x-real-ip": " 198.51.100.2 " }))).toBe("198.51.100.2");
    expect(clientOf(headers({ "x-forwarded-for": "", "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(clientOf(headers({ "x-forwarded-for": ", 203.0.113.7" }))).toBe("unknown");
    expect(clientOf(headers({}))).toBe("unknown");
  });

  it("prefers x-forwarded-for when both are there", () => {
    expect(clientOf(headers({ "x-forwarded-for": "203.0.113.7", "x-real-ip": "198.51.100.2" }))).toBe("203.0.113.7");
  });

  it("keeps a made-up name from growing the table: 100 characters at most", () => {
    expect(clientOf(headers({ "x-forwarded-for": "a".repeat(500) }))).toHaveLength(100);
  });
});
