import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { OWNER_RUN } from "@/lib/ai/allowance";
import { sentSchema } from "@/lib/ai/answerFormat";
import { draftEmail, draftSchema, type DraftDeps } from "@/lib/email/draft";
import { DRAFT_REASONS } from "@/lib/email/draftMessages";
import { buildDraft, DRAFT_PARTS, layoutPart, layoutSubject, missingParts, type DraftAnswer } from "@/lib/email/draftParts";
import { checkDraft } from "@/lib/email/draftCheck";
import { warehouseCase } from "@/lib/eval/emailCases";

// PF-39: the model answers in parts; our code builds the body, one part on each line, and changes layout only, never words.

const en = warehouseCase("en");

const answer: DraftAnswer = {
  subject: "Lighting costs in your halls",
  greeting: "Hello Jane Sample,",
  reason: "You are Head of Operations at Kestrel Sample Logistics.",
  offer: "Lagerlicht retrofits warehouses with motion-sensing LED lighting that cuts energy bills.",
  ask: "Would a 15-minute call next week be useful to see whether this fits your halls?",
  closing: "Kind regards",
  factsUsed: [{ fieldPath: "person.fullName", value: "Jane Sample" }],
};

const deps = (reply: unknown): DraftDeps => ({
  ...OWNER_RUN,
  switches: { dataEnabled: false, aiEnabled: true, ownKeysEnabled: false },
  model: () =>
    new MockLanguageModelV4({
      doGenerate: async () =>
        ({
          content: [{ type: "text", text: JSON.stringify(reply) }],
          finishReason: { unified: "stop", raw: "stop" },
          usage: { inputTokens: { total: 10, noCache: 10 }, outputTokens: { total: 10, text: 10 } },
          warnings: [],
        }) as never,
    }),
  instructions: () => "invented instructions",
});

const wordsOf = (text: string) => text.split(/[\s.]+/).filter(Boolean);

describe("buildDraft", () => {
  it("puts the five parts in their order, each on its own line, with one empty line between", () => {
    const { subject, body, factsUsed } = buildDraft(answer);
    expect(DRAFT_PARTS).toEqual(["greeting", "reason", "offer", "ask", "closing"]);
    expect(subject).toBe("Lighting costs in your halls");
    expect(body).toBe(
      "Hello Jane Sample,\n\nYou are Head of Operations at Kestrel Sample Logistics.\n\nLagerlicht retrofits warehouses with motion-sensing LED lighting that cuts energy bills.\n\nWould a 15-minute call next week be useful to see whether this fits your halls?\n\nKind regards",
    );
    expect(factsUsed).toEqual(answer.factsUsed);
    expect(body.split("\n\n")).toHaveLength(5);
  });

  it("gives the closing phrase a line of its own, whatever the model did inside the parts", () => {
    const run = buildDraft({ ...answer, ask: "Would a call help?\nKind regards", closing: "Kind regards" });
    expect(run.body.split("\n").at(-1)).toBe("Kind regards");
    expect(checkDraft(buildDraft(answer), en)).toEqual([]);
  });

  it("turns line breaks and runs of spaces inside a part into one space", () => {
    const { body } = buildDraft({ ...answer, reason: "  You are\nHead of   Operations\r\n at Kestrel\tSample Logistics.  ", greeting: "Hello\n\nJane Sample," });
    expect(body.split("\n\n")).toHaveLength(5);
    expect(body).toContain("Hello Jane Sample,\n\nYou are Head of Operations at Kestrel Sample Logistics.\n\n");
  });

  it("drops one full stop at the very end of the subject, and no other mark", () => {
    expect(layoutSubject("Lighting costs in your halls.")).toBe("Lighting costs in your halls");
    expect(layoutSubject("Lighting costs in your halls. ")).toBe("Lighting costs in your halls");
    expect(layoutSubject("Lighting costs in your halls?")).toBe("Lighting costs in your halls?");
    expect(layoutSubject("Lighting costs in your halls!")).toBe("Lighting costs in your halls!");
    expect(layoutSubject("Costs. Halls.")).toBe("Costs. Halls");
    expect(layoutSubject("Costs in your halls...")).toBe("Costs in your halls...");
    expect(layoutSubject("A\n\nsubject  in two lines")).toBe("A subject in two lines");
  });

  it("does not drop a full stop from any part of the body", () => {
    expect(layoutPart("One sentence.")).toBe("One sentence.");
    expect(buildDraft(answer).body.endsWith("Kind regards")).toBe(true);
  });

  it("never changes a word", () => {
    const messy: DraftAnswer = {
      subject: "  Lighting   costs\nin your halls.  ",
      greeting: "Hello\n Jane   Sample,",
      reason: "You are\r\nHead of   Operations\tat Kestrel Sample Logistics.",
      offer: "Lagerlicht retrofits   warehouses.\n\nIt uses motion-sensing LED lighting; it cuts energy bills.",
      ask: "Would a 15-minute call\nnext week be useful?",
      closing: "Kind\nregards",
      factsUsed: [],
    };
    const built = buildDraft(messy);
    expect(wordsOf(built.subject)).toEqual(wordsOf(messy.subject));
    expect(wordsOf(built.body)).toEqual(wordsOf(DRAFT_PARTS.map((part) => messy[part]).join(" ")));
  });

  it("keeps the characters of German and of numbers: only plain white space is touched", () => {
    const text = "Für 5 000 Hallen: größere Ersparnis – ohne «Umbau».";
    expect(layoutPart(text)).toBe(text);
  });
});

describe("missingParts", () => {
  it("names each part that is empty, blank or missing, in the order of the email", () => {
    expect(missingParts(answer)).toEqual([]);
    expect(missingParts({ ...answer, offer: "" })).toEqual([`${DRAFT_REASONS.partMissing}: offer.`]);
    expect(missingParts({ ...answer, greeting: "   ", closing: "\n" })).toEqual([`${DRAFT_REASONS.partMissing}: greeting.`, `${DRAFT_REASONS.partMissing}: closing.`]);
    expect(DRAFT_REASONS.partMissing).toBe("It leaves out a part of the email");
  });
});

describe("draftEmail with the answer in parts", () => {
  it("builds the body and accepts a draft whose parts pass every check", async () => {
    const result = await draftEmail(en, deps(answer));
    expect(result).toMatchObject({ ok: true, source: "ai" });
    expect(result.ok && result.source === "ai" && result.draft.body.split("\n\n")).toHaveLength(5);
  });

  it("tells `seen` about the built draft, with the closing phrase on its own line", async () => {
    let seen = "";
    await draftEmail(en, { ...deps(answer), seen: (draft) => void (seen = draft.body) });
    expect(seen.split("\n").at(-1)).toBe("Kind regards");
  });

  it.each(DRAFT_PARTS)("refuses an answer with the part “%s” empty, and names it", async (part) => {
    const result = await draftEmail(en, deps({ ...answer, [part]: "" }));
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error.kind).toBe("rejected");
    expect(!result.ok && result.error.message).toContain(`${DRAFT_REASONS.partMissing}: ${part}.`);
  });

  it.each(DRAFT_PARTS)("refuses an answer that leaves the part “%s” out altogether, and names it", async (part) => {
    const rest = Object.fromEntries(Object.entries(answer).filter(([key]) => key !== part));
    const result = await draftEmail(en, deps(rest));
    expect(!result.ok && result.error.kind).toBe("rejected");
    expect(!result.ok && result.error.message).toContain(`${DRAFT_REASONS.partMissing}: ${part}.`);
  });

  it("still refuses what the existing checks refuse, on the built body", async () => {
    const result = await draftEmail(en, deps({ ...answer, offer: "Lagerlicht retrofits warehouses. See https://lagerlicht.example.com." }));
    expect(!result.ok && result.error.message).toContain(DRAFT_REASONS.link);
  });
});

describe("the format the model is asked for", () => {
  it("has the subject, the five parts and the facts used, all required, and nothing more", () => {
    const sent = sentSchema(draftSchema) as { required: string[]; properties: Record<string, unknown>; additionalProperties: boolean };
    expect(Object.keys(sent.properties)).toEqual(["subject", ...DRAFT_PARTS, "factsUsed"]);
    expect([...sent.required].sort()).toEqual(Object.keys(sent.properties).sort());
    expect(sent.additionalProperties).toBe(false);
    expect(JSON.stringify(sent)).not.toContain('"default"');
  });
});
