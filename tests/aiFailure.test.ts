import { APICallError, RetryError } from "ai";
import { describe, expect, it, vi } from "vitest";
import { OWNER_RUN } from "@/lib/ai/allowance";
import { describeAiFailure } from "@/lib/ai/failure";
import { draftEmail, serverDraftDeps } from "@/lib/email/draft";
import { REAL_CASES } from "@/lib/eval/emailCases";
import { proposeIcp, serverProposeDeps } from "@/lib/icp/propose";

// A failed AI call explains itself in one line of the server log: what the library saw and what Groq said. Never the key, never
// what we sent. Every error body here is invented, in the shape of https://console.groq.com/docs/errors.

const KEY = "invented-not-a-key";
const ENV = { AI_ENABLED: "true", GROQ_API_KEY: KEY };
const DESCRIPTION = "We sell invented lighting to invented warehouses in Germany and Austria.";

const refusal = (status: number, error: object) => async () => Response.json({ error }, { status });

const completion = (content: string, finish: string) => async () =>
  Response.json({
    id: "invented",
    object: "chat.completion",
    created: 0,
    model: "openai/gpt-oss-20b",
    choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: finish }],
    usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
  });

async function logged(answer: () => Promise<Response>, ask: () => Promise<unknown> = () => proposeIcp(DESCRIPTION, serverProposeDeps(ENV, OWNER_RUN))) {
  const fetch = vi.fn(answer);
  vi.stubGlobal("fetch", fetch);
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const result = (await ask()) as { ok: boolean; error?: { kind: string } };
  const lines = log.mock.calls.map((call) => call.join(" "));
  log.mockRestore();
  return { result, lines, calls: fetch.mock.calls.length };
}

describe("the server log of a failed AI call", () => {
  it("names the error class, the status, Groq's type, code and message, and the finish reason", async () => {
    const { result, lines, calls } = await logged(refusal(400, { message: "Invented: failed to validate JSON.", type: "invalid_request_error", code: "json_validate_failed", failed_generation: "invented half an answer" }));
    expect(result.error?.kind).toBe("bad_response");
    expect(calls).toBe(1);
    expect(lines).toEqual(["AI call failed: error AI_APICallError | HTTP 400 | type invalid_request_error | code json_validate_failed | finish reason none | message: Invented: failed to validate JSON."]);
  });

  it("says none for what Groq did not give", async () => {
    const { lines } = await logged(refusal(400, { message: "Invented.", type: "invalid_request_error" }));
    expect(lines[0]).toContain("| code none |");
  });

  it("shows an answer cut off at the length limit", async () => {
    const { result, lines } = await logged(completion('{"industries": {"values": ["ware', "length"));
    expect(result.error?.kind).toBe("bad_response");
    expect(lines[0]).toContain("error AI_NoObjectGeneratedError | HTTP none");
    expect(lines[0]).toContain("finish reason length");
    expect(lines[0]).not.toContain("ware");
  });

  it("shows the length limit when no answer text came at all", async () => {
    const { result, lines } = await logged(completion("", "length"));
    expect(result.error?.kind).toBe("bad_response");
    expect(lines[0]).toContain("error AI_NoOutputGeneratedError");
    expect(lines[0]).toContain("finish reason length");
  });

  it("shows an answer that does not match the format, without the answer", async () => {
    const { lines } = await logged(completion('{"invented": "secret words"}', "stop"));
    expect(lines[0]).toContain("finish reason stop");
    expect(lines[0]).toContain("did not match schema");
    expect(lines[0]).not.toContain("secret words");
  });

  it("says where an answer that does not fit the format went wrong, by the format's own names and the validator's codes, never by the words written (PF-41)", async () => {
    const answer = {
      industries: { values: ["secret industry words"], evidence: "secret quote words" },
      industries_note: "none",
      sizeBands: { values: [], evidence: "not enough information" },
      hqCountries: { values: [], evidence: "not enough information" },
      buyers: { values: [{ role: "secret role words", levels: ["owner"] }], evidence: "secret quote words" },
      exclusions: { values: [], evidence: "not enough information" },
      notes: "none",
    };
    const { result, lines } = await logged(completion(JSON.stringify(answer), "stop"));
    expect(result.error?.kind).toBe("bad_response");
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/\| cause [\w > ]+ \(buyers\.values\.0\.role invalid_value\)$/);
    expect(lines[0]).not.toContain("secret");
  });

  it("adds no cause for a failure that is not a badly formed answer", async () => {
    const { lines } = await logged(refusal(401, { message: "Invented: bad key.", type: "invalid_request_error" }));
    expect(lines[0]).not.toContain("| cause ");
  });

  it("never prints the key or what was sent, even when Groq repeats them", async () => {
    const { lines } = await logged(refusal(400, { message: `Invented echo ${KEY} and gsk_invented123 of "${DESCRIPTION}" end`, type: "invalid_request_error" }));
    expect(lines[0]).not.toContain(KEY);
    expect(lines[0]).not.toContain("gsk_invented123");
    expect(lines[0]).not.toContain("invented lighting");
    expect(lines[0]).toContain("message: Invented echo");
    expect(lines[0]).toContain("end");
  });

  it("cuts a long message to 300 characters and keeps it on one line", async () => {
    const { lines } = await logged(refusal(400, { message: `first\nsecond ${"x".repeat(500)}`, type: "invalid_request_error" }));
    const message = lines[0].split("message: ")[1];
    expect(message).toHaveLength(300);
    expect(message.startsWith("first second x")).toBe(true);
    expect(lines[0]).not.toContain("\n");
  });

  it("never prints the person of a draft", async () => {
    const input = REAL_CASES[0];
    const { lines } = await logged(refusal(400, { message: `Invented: ${input.lead.person.fullName} at ${input.lead.company.name} refused`, type: "invalid_request_error" }), () => draftEmail(input, serverDraftDeps(ENV, OWNER_RUN)));
    expect(lines).toHaveLength(1);
    expect(lines[0]).not.toContain("Jane");
    expect(lines[0]).not.toContain("Sample");
    expect(lines[0]).not.toContain("Kestrel");
    expect(lines[0]).toContain("refused");
  });

  it("is silent when the call works, and when nothing was asked", async () => {
    const off = await logged(completion("", "stop"), () => proposeIcp(DESCRIPTION, serverProposeDeps({}, OWNER_RUN)));
    expect(off.lines).toEqual([]);
    expect(off.calls).toBe(0);
  });
});

describe("describeAiFailure", () => {
  const call = (statusCode: number | undefined) => new APICallError({ message: "Invented", url: "https://invented.example.com", requestBodyValues: { messages: "never printed" }, statusCode });

  it("reads the last error of a retried call", () => {
    const line = describeAiFailure(new RetryError({ message: "Invented", reason: "maxRetriesExceeded", errors: [call(500), call(503)] }));
    expect(line).toContain("error AI_APICallError | HTTP 503");
    expect(line).not.toContain("never printed");
  });

  it("names only the class of an error that is not the library's", () => {
    expect(describeAiFailure(new TypeError("could repeat anything"))).toBe("AI call failed: error TypeError | HTTP none | type none | code none | finish reason none | message: none");
  });

  it("copes with something that is no error at all", () => {
    expect(describeAiFailure("could repeat anything")).toContain("error unknown");
  });
});
