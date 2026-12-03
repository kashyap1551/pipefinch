import { describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/profile/route";
import { PROFILE_MESSAGES } from "@/lib/icp/messages";

const request = (body: unknown) =>
  new Request("http://localhost/api/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: typeof body === "string" ? body : JSON.stringify(body) });

const description = "We sell lighting to warehouses in Germany and Austria.";

describe("POST /api/profile", () => {
  it("says AI is switched off, and sends nothing", async () => {
    const response = await POST(request({ description }));
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ ok: false, error: { kind: "ai_off", message: PROFILE_MESSAGES.ai_off } });
  });

  it.each([
    ["no body", ""],
    ["a body that is not JSON", "{"],
    ["no description", {}],
    ["a description that is not text", { description: 5 }],
    ["something extra", { description, apiKey: "invented-not-a-key" }],
  ])("refuses %s", async (_, body) => {
    const response = await POST(request(body));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ ok: false, error: { kind: "bad_request", message: PROFILE_MESSAGES.bad_request } });
  });

  it("answers a server without a key plainly, naming nothing secret", async () => {
    vi.stubEnv("AI_ENABLED", "true");
    const response = await POST(request({ description }));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, error: { kind: "not_set_up", message: PROFILE_MESSAGES.not_set_up } });
  });

  it("returns the checked proposal when the (mocked) AI service answers", async () => {
    vi.stubEnv("AI_ENABLED", "true");
    vi.stubEnv("GROQ_API_KEY", "invented-not-a-key");
    const nothing = { values: [], evidence: "not enough information" };
    const content = JSON.stringify({
      industries: { values: ["warehousing"], evidence: "warehouses" },
      industries_note: null,
      sizeBands: nothing,
      hqCountries: { values: ["germany", "austria"], evidence: "in Germany and Austria" },
      buyers: nothing,
      exclusions: nothing,
      notes: "",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          id: "invented",
          object: "chat.completion",
          created: 0,
          model: "openai/gpt-oss-20b",
          choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
          usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
        }),
      ),
    );
    const response = await POST(request({ description }));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
    expect(body.proposal.hqCountries.values).toEqual(["germany", "austria"]);
    expect(body.proposal.sizeBands).toEqual(nothing);
  });
});
