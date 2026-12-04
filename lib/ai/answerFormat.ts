import { jsonSchema, type JSONSchema7 } from "ai";
import { z } from "zod";

// The format an AI answer must follow, as it is sent. Groq's strict mode takes a SUBSET of JSON Schema; which keywords ours may
// hold is checked by tests/answerFormat.test.ts. Sources: docs/DECISIONS.md, "Groq".

/** zod's JSON Schema without "$schema", which is not among the keywords Groq lists. */
export function sentSchema(schema: z.ZodType): JSONSchema7 {
  const sent: Record<string, unknown> = { ...z.toJSONSchema(schema, { target: "draft-7" }) };
  delete sent.$schema;
  return sent as JSONSchema7;
}

/** For `Output.object`: sends `sentSchema`, and our zod schema checks what comes back. */
export function answerFormat<T>(schema: z.ZodType<T>) {
  return jsonSchema<T>(sentSchema(schema), {
    validate: (value) => {
      const read = schema.safeParse(value);
      return read.success ? { success: true, value: read.data } : { success: false, error: read.error };
    },
  });
}
