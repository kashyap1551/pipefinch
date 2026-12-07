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

/**
 * For `Output.object`: sends `sentSchema`, and our zod schema checks what comes back. `reader` (PF-39) is for a format whose answer
 * is read a little more kindly than it is asked: it is never sent.
 */
export function answerFormat<T>(schema: z.ZodType<T>, reader: z.ZodType<T> = schema) {
  return jsonSchema<T>(sentSchema(schema), {
    validate: (value) => {
      const read = reader.safeParse(value);
      return read.success ? { success: true, value: read.data } : { success: false, error: read.error };
    },
  });
}
