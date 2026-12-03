import { createHash } from "node:crypto";
import { z } from "zod";
import { GENERATION_SETTINGS } from "../ai/settings";
import { readInstructions } from "./instructions";
import { modelAnswerSchema } from "./proposal";
import { buildPrompt } from "./propose";

// A short fingerprint of everything that decides what an eval run asks: model, instructions, answer format, settings, descriptions.

export function icpRequestHash(descriptions: readonly string[], model: string): string {
  const request = {
    model,
    instructions: readInstructions(),
    schema: z.toJSONSchema(modelAnswerSchema),
    settings: GENERATION_SETTINGS,
    prompts: descriptions.map(buildPrompt),
  };
  return createHash("sha256").update(JSON.stringify(request), "utf8").digest("hex").slice(0, 10);
}
