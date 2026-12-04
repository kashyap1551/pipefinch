import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { OWNER_RUN } from "@/lib/ai/allowance";
import { EXAMPLES } from "@/lib/demo/examples";
import { INDUSTRIES_PLACEHOLDER, INSTRUCTIONS_FILE, readInstructions, withIndustryList } from "@/lib/icp/instructions";
import { checkProposal, NOT_ENOUGH } from "@/lib/icp/proposal";
import { proposeIcp, serverProposeDeps } from "@/lib/icp/propose";
import { INDUSTRIES } from "@/lib/leads/vocab";
import { mapIndustry } from "@/lib/leads/vocabMap";
import { fixture } from "./helpers";

// The model is told our industry names: our code puts the list into the instruction text (PF-5c).

const LIST = INDUSTRIES.join(", ");
const times = (text: string, piece: string) => text.split(piece).length - 1;

describe("the industry list in the instructions", () => {
  it("has exactly one place for it in the file", () => {
    expect(INDUSTRIES_PLACEHOLDER).toBe("{INDUSTRY_LIST}");
    expect(times(readFileSync(INSTRUCTIONS_FILE, "utf8"), INDUSTRIES_PLACEHOLDER)).toBe(1);
  });

  it("is our list as written, comma-separated on one line, in its own order", () => {
    const sent = readInstructions();
    expect(sent).not.toContain(INDUSTRIES_PLACEHOLDER);
    expect(sent.split("\n")[sent.split("\n").indexOf("Industry list:") + 1]).toBe(LIST);
    expect(times(sent, LIST)).toBe(1);
  });

  it("changes nothing else in the text", () => {
    const file = readFileSync(INSTRUCTIONS_FILE, "utf8").replace(/^# [^\n]*\n\n/, "");
    expect(readInstructions()).toBe(file.split(INDUSTRIES_PLACEHOLDER).join(LIST));
  });

  it.each(["no place at all", "{INDUSTRY_LIST} and again {INDUSTRY_LIST}"])("is refused for a text with %j", (text) => {
    expect(() => withIndustryList(text)).toThrow(INDUSTRIES_PLACEHOLDER);
  });

  it("travels in the request once, holding every industry name once", async () => {
    const saved = fixture("groq/T2.json") as { content: { text: string }[] };
    const fetch = vi.fn(async () =>
      Response.json({
        id: "invented",
        object: "chat.completion",
        created: 0,
        model: "openai/gpt-oss-20b",
        choices: [{ index: 0, message: { role: "assistant", content: saved.content[0].text }, finish_reason: "stop" }],
        usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
      }),
    );
    vi.stubGlobal("fetch", fetch);
    await proposeIcp(EXAMPLES[1].description, serverProposeDeps({ AI_ENABLED: "true", GROQ_API_KEY: "invented-not-a-key" }, OWNER_RUN));
    const body = String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body);
    expect(times(body, LIST)).toBe(1);
    expect(body).not.toContain(INDUSTRIES_PLACEHOLDER);
    // Each name as one entry of the list: three names hold a comma of their own, so the list cannot simply be split.
    const entries = `, ${LIST}, `;
    expect(new Set(INDUSTRIES).size).toBe(INDUSTRIES.length);
    for (const name of INDUSTRIES) expect(times(entries, `, ${name}, `), name).toBe(1);
  });
});

describe("every listed industry, as the model may write it back", () => {
  it("is all of them", () => expect(INDUSTRIES).toHaveLength(147));

  it("maps to itself", () => {
    for (const name of INDUSTRIES) expect(mapIndustry(name), name).toBe(name);
  });

  it("is kept as an industry and as an exclusion", () => {
    const nothing = { values: [], evidence: NOT_ENOUGH };
    const description = "An invented seller of invented things.";
    for (const name of INDUSTRIES) {
      const quoted = { values: [name], evidence: "invented things" };
      const { proposal } = checkProposal({ industries: quoted, industries_note: "none", sizeBands: nothing, hqCountries: nothing, buyers: nothing, exclusions: quoted, notes: "" }, description);
      expect(proposal.industries.values, name).toEqual([name]);
      expect(proposal.exclusions.values, name).toEqual([name]);
      expect(proposal.notes, name).toBe("");
    }
  });
});
