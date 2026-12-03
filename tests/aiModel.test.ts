import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { OWNER_RUN } from "@/lib/ai/allowance";
import { DEFAULT_GROQ_MODEL, getModel, MissingSettingError, modelName } from "@/lib/ai/model";
import { GENERATION_SETTINGS } from "@/lib/ai/settings";
import { INSTRUCTIONS_FILE, readInstructions } from "@/lib/icp/instructions";
import { buildPrompt, proposeIcp, serverProposeDeps } from "@/lib/icp/propose";
import { JOB_LEVELS, JOB_ROLES, SIZE_BANDS } from "@/lib/leads/vocab";
import { fixture } from "./helpers";

const KEY = "invented-not-a-key";

describe("model settings", () => {
  it("lives in one object: temperature 0, a fixed seed, room for the answer, medium reasoning, strict structured output", () => {
    expect(GENERATION_SETTINGS).toEqual({
      temperature: 0,
      seed: 20261203,
      maxOutputTokens: 4096,
      providerOptions: { groq: { reasoningEffort: "medium", structuredOutputs: true, strictJsonSchema: true } },
    });
  });

  it("uses the documented default model unless GROQ_MODEL says otherwise", () => {
    expect(DEFAULT_GROQ_MODEL).toBe("openai/gpt-oss-20b");
    expect(modelName({})).toBe("openai/gpt-oss-20b");
    expect(modelName({ GROQ_MODEL: "  " })).toBe("openai/gpt-oss-20b");
    expect(modelName({ GROQ_MODEL: "openai/gpt-oss-120b" })).toBe("openai/gpt-oss-120b");
  });

  it("names the missing variable and never a value", () => {
    expect(() => getModel({ GROQ_MODEL: "openai/gpt-oss-20b" })).toThrow(MissingSettingError);
    expect(() => getModel({})).toThrow("GROQ_API_KEY is not set");
  });

  it("reads the settings when called", () => {
    vi.stubEnv("GROQ_API_KEY", KEY);
    vi.stubEnv("GROQ_MODEL", "openai/gpt-oss-120b");
    expect((getModel() as { modelId: string }).modelId).toBe("openai/gpt-oss-120b");
  });
});

const hash10 = (text: string | Buffer) => createHash("sha256").update(text).digest("hex").slice(0, 10);

describe("the instruction text", () => {
  // Pinned: any edit to the text shows up here. Changing the text needs a new hash AND the owner's approval (docs/WORDING.md).
  it("is the pinned draft: the file, and what is sent of it", () => {
    expect(hash10(readFileSync(INSTRUCTIONS_FILE))).toBe("4e244c5348");
    expect(hash10(readInstructions())).toBe("77e56c9128");
  });

  it("is the reviewer's first draft with the two changes of PF-4, and no other", () => {
    const decided = readFileSync("docs/drafts/ICP-INSTRUCTIONS.md", "utf8")
      .replace("using only the allowed values given below", "using only the values the answer format allows")
      .replace("Use only the allowed values listed for", "Use only the values the answer format allows for");
    expect(readFileSync(INSTRUCTIONS_FILE, "utf8")).toBe(decided);
  });

  it("is sent without its title line, and otherwise whole", () => {
    const [title, blank, ...body] = readFileSync(INSTRUCTIONS_FILE, "utf8").split("\n");
    expect(title).toMatch(/^# .*DRAFT/);
    expect(blank).toBe("");
    expect(readInstructions()).toBe(body.join("\n"));
    expect(readInstructions()).not.toContain("DRAFT");
    expect(readInstructions().startsWith("You turn")).toBe(true);
  });
});

/** The request as it would leave for Groq, captured by a mocked fetch. Nothing goes over the network. */
async function capturedRequest(description: string) {
  const saved = fixture("groq/T2.json") as { content: { text: string }[] };
  const fetch = vi.fn(async () =>
    Response.json({
      id: "invented",
      object: "chat.completion",
      created: 0,
      model: DEFAULT_GROQ_MODEL,
      choices: [{ index: 0, message: { role: "assistant", content: saved.content[0].text }, finish_reason: "stop" }],
      usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
    }),
  );
  vi.stubGlobal("fetch", fetch);
  const result = await proposeIcp(description, serverProposeDeps({ AI_ENABLED: "true", GROQ_API_KEY: KEY }, OWNER_RUN));
  const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
  return { result, calls: fetch.mock.calls.length, url: String(url), init, body: JSON.parse(String(init.body)) };
}

const T2 = "Lagerlicht has 60 people and retrofits warehouses with motion-sensing LED lighting that cuts energy bills. Our customers are logistics firms and manufacturers with large halls in Germany, Austria and Switzerland.";

describe("the request to the model", () => {
  it("sends the instructions, the description and the settings, once", async () => {
    const { result, calls, url, body } = await capturedRequest(T2);
    expect(result.ok).toBe(true);
    expect(calls).toBe(1);
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(body).toMatchObject({ model: "openai/gpt-oss-20b", temperature: 0, seed: 20261203, max_tokens: 4096, reasoning_effort: "medium" });
    expect(body.messages).toEqual([
      { role: "system", content: readInstructions() },
      { role: "user", content: buildPrompt(T2) },
    ]);
    expect(buildPrompt(T2)).toBe(`<description>\n${T2}\n</description>`);
  });

  it("asks for strict structured output that Groq's strict mode accepts", async () => {
    const { body } = await capturedRequest(T2);
    expect(body.response_format.type).toBe("json_schema");
    expect(body.response_format.json_schema.strict).toBe(true);

    // Strict mode: every property required, no other properties, at every level.
    const objects: Record<string, unknown>[] = [];
    const walk = (node: unknown) => {
      if (typeof node !== "object" || node === null) return;
      if ((node as { type?: unknown }).type === "object") objects.push(node as Record<string, unknown>);
      Object.values(node).forEach(walk);
    };
    walk(body.response_format.json_schema.schema);
    expect(objects.length).toBeGreaterThanOrEqual(7);
    for (const object of objects) {
      expect(object.additionalProperties).toBe(false);
      expect(object.required).toEqual(Object.keys(object.properties as object));
    }
  });

  it("offers only our allowed values for the small lists, and plain text for industries and countries", async () => {
    const { body } = await capturedRequest(T2);
    const { properties } = body.response_format.json_schema.schema;
    expect(Object.keys(properties)).toEqual(["industries", "industries_note", "sizeBands", "hqCountries", "buyers", "exclusions", "notes"]);
    for (const field of ["industries", "exclusions", "hqCountries"]) expect(properties[field].properties.values.items, field).toEqual({ type: "string" });
    expect(properties.sizeBands.properties.values.items.enum).toEqual([...SIZE_BANDS]);
    const buyer = properties.buyers.properties.values.items.properties;
    expect(buyer.levels.items.enum).toEqual([...JOB_LEVELS]);
    // A role from our list, or "none" (a buyer defined by level alone). No null anywhere (tests/noValue.test.ts).
    expect(buyer.role).toEqual({ type: "string", enum: [...JOB_ROLES, "none"] });
    expect(properties.industries_note).toEqual({ type: "string", enum: ["any industry", "none"] });
  });

  it("is small: no long list of values travels with it", async () => {
    const { init } = await capturedRequest(T2);
    expect(String(init.body).length).toBeLessThan(5000);
    expect(String(init.body)).not.toContain("translation and localization");
    expect(String(init.body)).not.toContain("zimbabwe");
  });

  it("keeps the key in the header, out of the body", async () => {
    const { init } = await capturedRequest(T2);
    expect(new Headers(init.headers).get("authorization")).toBe(`Bearer ${KEY}`);
    expect(String(init.body)).not.toContain(KEY);
  });
});
