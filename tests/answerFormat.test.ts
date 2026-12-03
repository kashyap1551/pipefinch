import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { OWNER_RUN } from "@/lib/ai/allowance";
import { sentSchema } from "@/lib/ai/answerFormat";
import { draftEmail, draftSchema, serverDraftDeps } from "@/lib/email/draft";
import { REAL_CASES } from "@/lib/eval/emailCases";
import { modelAnswerSchema } from "@/lib/icp/proposal";
import { proposeIcp, serverProposeDeps } from "@/lib/icp/propose";

// THE SCHEMA CHECK. Both AI answer formats must stay inside what Groq's structured-outputs page lists for strict mode
// (https://console.groq.com/docs/structured-outputs, "Schema Requirements"; docs/DECISIONS.md, "Groq"):
// types string, number, boolean, integer, object, array; enum; every property required; additionalProperties false.
// A keyword that is not listed there fails here, whether Groq would take it or not. The page also lists anyOf and unions with
// null, but Groq refused a real answer over one (PF-5b): no null, no type array and no anyOf, oneOf or allOf, at any level.

const KEYWORDS = ["type", "properties", "required", "additionalProperties", "items", "enum"];
const TYPES = ["string", "number", "boolean", "integer", "object", "array"];
const COMPOSITIONS = ["anyOf", "oneOf", "allOf"];

type Node = Record<string, unknown>;

/** Everything in a schema that the page does not allow, each with its place. */
function problems(node: unknown, at = "root"): string[] {
  if (typeof node !== "object" || node === null || Array.isArray(node)) return [`${at}: not a schema`];
  const schema = node as Node;
  const found = Object.keys(schema).filter((key) => !KEYWORDS.includes(key)).map((key) => `${at}: keyword ${key}`);
  const types = schema.type === undefined ? [] : [schema.type].flat();
  if (Array.isArray(schema.type)) found.push(`${at}: a type array`);
  found.push(...types.filter((type) => !TYPES.includes(type as string)).map((type) => `${at}: type ${String(type)}`));
  if (types.length === 0) found.push(`${at}: no type`);
  if (Array.isArray(schema.enum) && schema.enum.includes(null)) found.push(`${at}: null among the allowed values`);
  if (types.includes("object")) {
    const properties = (schema.properties ?? {}) as Node;
    if (schema.additionalProperties !== false) found.push(`${at}: additionalProperties is not false`);
    const required = (schema.required ?? []) as string[];
    found.push(...Object.keys(properties).filter((name) => !required.includes(name)).map((name) => `${at}: ${name} is not required`));
    for (const [name, child] of Object.entries(properties)) found.push(...problems(child, `${at}.${name}`));
  }
  if (types.includes("array")) found.push(...problems(schema.items, `${at}[]`));
  // Refused above; what stands inside is read too, so that nothing hides there.
  for (const composition of COMPOSITIONS) {
    ((schema[composition] ?? []) as unknown[]).forEach((child, i) => found.push(...problems(child, `${at}|${i}`)));
  }
  return found;
}

/** The format as it would leave for Groq, from a mocked fetch. Nothing goes over the network. */
async function sent(ask: (env: Record<string, string>) => Promise<unknown>) {
  const fetch = vi.fn(async () => Response.json({ error: { message: "invented", type: "invalid_request_error" } }, { status: 400 }));
  vi.stubGlobal("fetch", fetch);
  vi.spyOn(console, "error").mockImplementation(() => {});
  await ask({ AI_ENABLED: "true", GROQ_API_KEY: "invented-not-a-key" });
  const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
  return JSON.parse(String(init.body)).response_format.json_schema as { strict: boolean; schema: Node };
}

const FORMATS = [
  ["customer profile", modelAnswerSchema, (env: Record<string, string>) => proposeIcp("We sell lighting to warehouses in Germany and Austria.", serverProposeDeps(env, OWNER_RUN))],
  ["email draft", draftSchema, (env: Record<string, string>) => draftEmail(REAL_CASES[0], serverDraftDeps(env, OWNER_RUN))],
] as const;

describe.each(FORMATS)("schema check: the %s format", (_, schema, ask) => {
  it("is sent strict, holding only what Groq lists for strict mode", async () => {
    const format = await sent(ask);
    expect(format.strict).toBe(true);
    expect(format.schema.type).toBe("object");
    expect(problems(format.schema)).toEqual([]);
  });

  it("is sent as the request hash reads it", async () => {
    expect((await sent(ask)).schema).toEqual(sentSchema(schema));
  });
});

describe("schema check: the check itself", () => {
  it.each<[string, z.ZodType, string]>([
    ["a length limit", z.strictObject({ a: z.string().min(2) }), "root.a: keyword minLength"],
    ["a list limit", z.strictObject({ a: z.array(z.string()).max(3) }), "root.a: keyword maxItems"],
    ["a pattern", z.strictObject({ a: z.string().regex(/^x/) }), "root.a: keyword pattern"],
    ["a format", z.strictObject({ a: z.email() }), "root.a: keyword format"],
    ["a number limit", z.strictObject({ a: z.number().min(1) }), "root.a: keyword minimum"],
    ["an optional field", z.strictObject({ a: z.string().optional() }), "root: a is not required"],
    ["an open object", z.object({ a: z.looseObject({}) }), "root.a: additionalProperties is not false"],
    ["a fixed value", z.strictObject({ a: z.literal("x") }), "root.a: keyword const"],
    ["a limit inside a union", z.strictObject({ a: z.string().max(2).nullable() }), "root.a|0: keyword maxLength"],
    ["a text that may be null", z.strictObject({ a: z.string().nullable() }), "root.a: a type array"],
    ["a list value that may be null", z.strictObject({ a: z.enum(["x"]).nullable() }), "root.a: keyword anyOf"],
    ["the null inside such a union", z.strictObject({ a: z.enum(["x"]).nullable() }), "root.a|1: type null"],
    ["a union without null", z.strictObject({ a: z.union([z.string(), z.number()]) }), "root.a: a type array"],
    ["a union deep down", z.strictObject({ a: z.array(z.strictObject({ b: z.enum(["x"]).nullable() })) }), "root.a[].b: keyword anyOf"],
    ["a joined schema", z.strictObject({ a: z.intersection(z.string(), z.string()) }), "root.a: keyword allOf"],
  ])("catches %s", (_, schema, problem) => {
    expect(problems(sentSchema(schema))).toContain(problem);
  });

  it.each<[string, object, string]>([
    ["a type array", { type: ["string", "null"] }, "root: a type array"],
    ["a oneOf", { oneOf: [{ type: "string" }] }, "root: keyword oneOf"],
    ["null among the allowed values", { type: "string", enum: ["x", null] }, "root: null among the allowed values"],
  ])("catches %s, written by hand", (_, schema, problem) => {
    expect(problems(schema)).toContain(problem);
  });
});
