import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_GROQ_MODEL } from "@/lib/ai/model";
import { DRAFT_REASONS } from "@/lib/email/draftMessages";
import { emailRequestHash, runEmailEval } from "@/lib/eval/emailRun";
import { REAL_CASES } from "@/lib/eval/emailCases";
import { fixture, savedDraft } from "./helpers";

const collect = () => {
  const lines: string[] = [];
  return { lines, log: (line: string) => void lines.push(line), text: () => lines.join("\n") };
};

describe("the email eval command", () => {
  // Pinned: the owner compares this value with the first line of a real run, to know that the run asked what was reviewed.
  // PF-36: five cases now (the fifth is the cold-chain lead who is new in role), rules 1 to 19, and a field more in the answer format.
  // It was 7b874ff92b for the four drafts with rules 1 to 16 (and d653919fb8 with rules 1 to 15).
  // PF-37: rules 17, 18 and 20 as the owner approved them on 2026-12-07; e5e5a2e609 was the request of live check 1 (rules 17 to 19 of PF-36).
  // PF-39: the answer in five parts and rules 1 and 20 reworded (the owner approved both on 2026-12-07); it was 44e02048dc before.
  it("has the pinned request hash for the five drafts with the default model", () => {
    expect(REAL_CASES).toHaveLength(5);
    // PF-97: the new instruction text (a DRAFT) changed the request: it was ee24daacb1.
    expect(emailRequestHash(DEFAULT_GROQ_MODEL)).toBe("56b8f32e54");
  });

  it("changes when the new case is left out, so the owner can tell which request a run asked", () => {
    expect(emailRequestHash(DEFAULT_GROQ_MODEL, REAL_CASES.slice(0, 4))).not.toBe(emailRequestHash(DEFAULT_GROQ_MODEL));
  });

  it("--dry scores the saved answers without any call", async () => {
    const out = collect();
    const pause = vi.fn();
    await expect(runEmailEval(["--dry"], {}, { log: out.log, pause })).resolves.toBe(0); // the network guard fails this test if anything is sent
    expect(pause).not.toHaveBeenCalled();
    expect(out.text()).toContain("Saved answers only");
    expect(out.text()).toMatch(/\| email-good-en \| en \| accept \| accepted \| yes \|/);
    expect(out.text()).toMatch(/\| email-good-de \| de \| accept \| accepted \| yes \|/);
    expect(out.text()).toMatch(/\| email-made-up-fact \| en \| reject \| rejected \| yes \|/);
    expect(out.text()).toMatch(/\| email-banned-phrase \| de \| reject \| rejected \| yes \|/);
    expect(out.text()).toMatch(/\| email-good-coldchain-en \| en \| accept \| accepted \| yes \|/);
    expect(out.text()).toMatch(/\| email-filler-opening \| en \| reject \| rejected \| yes \| .*“reaching out”/);
    expect(out.text()).toMatch(/\| email-targeting-sentence \| de \| reject \| rejected \| yes \| .*“richtet sich an”/);
    expect(out.text()).toContain("7 of 7 as expected"); // PF-36: was "4 of 4" before the three new saved answers
  });

  it("--dry fails when a saved answer is judged otherwise", async () => {
    const out = collect();
    const model = () => new MockLanguageModelV4({ doGenerate: async () => fixture("groq/email-good-en.json") as never });
    await expect(runEmailEval(["--dry"], {}, { log: out.log, model })).resolves.toBe(1);
  });

  it.each([{}, { EMAIL_EVAL_GO: "YES" }, { ICP_EVAL_GO: "yes" }, { AI_ENABLED: "true", GROQ_API_KEY: "invented-not-a-key" }])("without EMAIL_EVAL_GO=yes (%o) calls nothing", async (env) => {
    const out = collect();
    const model = vi.fn();
    await expect(runEmailEval([], env, { log: out.log, model })).resolves.toBe(1);
    expect(model).not.toHaveBeenCalled();
    expect(out.lines[0]).toMatch(/^Request hash: [0-9a-f]{10}/);
    expect(out.text()).toContain("EMAIL_EVAL_GO=yes");
  });

  it("with the go but AI switched off calls nothing", async () => {
    const out = collect();
    const model = vi.fn();
    await expect(runEmailEval([], { EMAIL_EVAL_GO: "yes" }, { log: out.log, model })).resolves.toBe(1);
    expect(model).not.toHaveBeenCalled();
    expect(out.text()).toContain("AI_ENABLED");
  });

  describe("--only", () => {
    it("asks for the case of one saved answer, once, without waiting", async () => {
      const events: string[] = [];
      const model = () =>
        new MockLanguageModelV4({
          doGenerate: async () => {
            events.push("call");
            return fixture("groq/email-good-de.json") as never;
          },
        });
      const pause = vi.fn();
      await expect(runEmailEval(["--only", "email-good-de"], { EMAIL_EVAL_GO: "yes", AI_ENABLED: "true" }, { log: (line) => void events.push(line), model, pause })).resolves.toBe(0);
      expect(events.filter((e) => e === "call")).toHaveLength(1);
      expect(pause).not.toHaveBeenCalled();
      expect(events.join("\n")).toMatch(/\| bakery-de \| de \| accepted \|/);
      expect(events.join("\n")).toContain("1 of 1 accepted by our checks");
      expect(events[0]).toContain("1 draft)");
    });

    it("sends exactly one request, even when the service says to try again, and says why it failed", async () => {
      const out = collect();
      const fetch = vi.fn(async () => Response.json({ error: { message: "Invented: busy.", type: "api_error" } }, { status: 503 }));
      vi.stubGlobal("fetch", fetch);
      await runEmailEval(["--only", "email-good-en"], { EMAIL_EVAL_GO: "yes", AI_ENABLED: "true", GROQ_API_KEY: "invented-not-a-key" }, { log: out.log });
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(out.text()).toContain("warehouse-en: AI call failed: error AI_APICallError | HTTP 503 | type api_error");
    });

    it("shows what the model generated when the answer was refused, without the key or the person", async () => {
      const out = collect();
      const error = { message: "Invented: no match.", type: "invalid_request_error", code: "json_validate_failed", failed_generation: '{"subject": "Invented", "body": "Hello Jane Sample, invented-not-a-key"' };
      vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error }, { status: 400 })));
      await runEmailEval(["--only", "email-good-en"], { EMAIL_EVAL_GO: "yes", AI_ENABLED: "true", GROQ_API_KEY: "invented-not-a-key" }, { log: out.log });
      const line = out.lines.find((l) => l.startsWith("warehouse-en: failed_generation (first 300 characters): "))!;
      expect(line).toContain('{"subject": "Invented"');
      expect(line).not.toContain("invented-not-a-key");
      expect(line).not.toContain("Jane");
    });

    it("scores that saved answer alone with --dry", async () => {
      const out = collect();
      await expect(runEmailEval(["--dry", "--only", "email-made-up-fact"], {}, { log: out.log })).resolves.toBe(0);
      expect(out.text()).toContain("1 of 1 as expected");
      expect(out.text()).not.toContain("| email-good-en |");
    });

    it("has its own request hash: that one request", async () => {
      const one = collect();
      const all = collect();
      await runEmailEval(["--dry", "--only", "email-good-en"], {}, { log: one.log });
      await runEmailEval(["--dry"], {}, { log: all.log });
      expect(one.lines[0].split(" (")[0]).not.toBe(all.lines[0].split(" (")[0]);
    });

    it.each([["--only"], ["--only", "warehouse-en"]])("refuses %s %s without a call", async (...argv) => {
      const out = collect();
      const model = vi.fn();
      await expect(runEmailEval(argv, { EMAIL_EVAL_GO: "yes", AI_ENABLED: "true" }, { log: out.log, model })).resolves.toBe(1);
      expect(model).not.toHaveBeenCalled();
      expect(out.text()).toContain("--only needs one of: email-good-en, email-good-de, email-made-up-fact, email-banned-phrase");
    });
  });

  describe("every draft is printed", () => {
    // PF-39: the saved answers are in parts; what is printed is the draft built from them.
    const answered = savedDraft;
    const answering = (name: string) => () => new MockLanguageModelV4({ doGenerate: async () => fixture(`groq/${name}.json`) as never });
    const GO = { EMAIL_EVAL_GO: "yes", AI_ENABLED: "true" };

    it("in a real run: accepted and refused, with subject and text, after the table", async () => {
      const out = collect();
      await runEmailEval([], GO, { log: out.log, model: answering("email-good-en"), pause: async () => {} });
      const { subject, body } = answered("email-good-en");
      expect(out.lines).toContain(`\n--- warehouse-en: accepted ---\nSubject: ${subject}\n\n${body}`);
      // The English answer for the German bakery: refused, and still shown, under its reasons.
      const refused = out.lines.find((line) => line.startsWith("\n--- bakery-de: rejected ---\n"))!;
      expect(refused.split("\n")[2]).toMatch(/^Reason: /);
      expect(refused.split("\n")[2]).toContain(DRAFT_REASONS.noSie);
      expect(refused.endsWith(`\nSubject: ${subject}\n\n${body}`)).toBe(true);
      expect(out.lines.filter((line) => line.startsWith("\n--- "))).toHaveLength(REAL_CASES.length);
      expect(out.lines.findIndex((line) => line.startsWith("\n--- "))).toBeGreaterThan(out.lines.findIndex((line) => line.includes("accepted by our checks")));
    });

    it("names every reason above a refused draft, not only the first four", async () => {
      const out = collect();
      await runEmailEval(["--only", "email-good-de"], GO, { log: out.log, model: answering("email-made-up-fact") });
      const row = out.lines.find((line) => line.startsWith("| bakery-de |"))!;
      const block = out.lines.find((line) => line.startsWith("\n--- bakery-de: rejected ---\n"))!;
      expect(row).toMatch(/\(\+\d+\) \|$/); // the table stays short
      const reason = block.split("\n")[2];
      expect(reason).toMatch(/^Reason: /);
      expect(reason).not.toMatch(/\(\+\d+\)/);
      expect(reason).toContain("“900”");
      expect(block).toContain(`Subject: ${answered("email-made-up-fact").subject}`);
    });

    it("prints a claim the description does not make like any other reason", async () => {
      const saved = fixture("groq/email-good-de.json") as { content: { type: string; text: string }[] };
      const written = JSON.parse(saved.content[0].text) as { offer: string };
      const claiming = { ...written, offer: written.offer.replace("eine Tablet-Kasse", "eine nahtlos integrierte Tablet-Kasse") };
      const out = collect();
      const model = () => new MockLanguageModelV4({ doGenerate: async () => ({ ...saved, content: [{ type: "text", text: JSON.stringify(claiming) }] }) as never });
      await runEmailEval(["--only", "email-good-de"], GO, { log: out.log, model });
      const reasons = `${DRAFT_REASONS.claim}: “nahtlos”. ${DRAFT_REASONS.claim}: “integrierte”.`;
      expect(out.lines).toContain(`| bakery-de | de | rejected | ${reasons} |`);
      expect(out.lines.find((line) => line.startsWith("\n--- bakery-de: rejected ---\n"))!.split("\n")[2]).toBe(`Reason: ${reasons}`);
    });

    it("with --dry: the saved drafts too, and the table as before", async () => {
      const out = collect();
      await runEmailEval(["--dry"], {}, { log: out.log });
      const { subject, body } = answered("email-banned-phrase");
      const refused = out.lines.find((line) => line.startsWith("\n--- email-banned-phrase: rejected ---\nReason: "))!;
      expect(refused).toContain("“gratuliere”");
      expect(refused.endsWith(`\nSubject: ${subject}\n\n${body}`)).toBe(true);
      expect(out.lines.filter((line) => line.startsWith("\n--- "))).toHaveLength(7); // PF-36: was 4
      expect(out.lines).toContain("| Saved answer | Language | Expected | Result | As expected | Reason |");
    });

    it("prints no draft where no answer came", async () => {
      const out = collect();
      vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: { message: "Invented: busy.", type: "api_error" } }, { status: 503 })));
      await runEmailEval(["--only", "email-good-en"], { ...GO, GROQ_API_KEY: "invented-not-a-key" }, { log: out.log });
      expect(out.text()).not.toContain("\n--- ");
    });
  });

  it("with the go asks once per case, waiting between two calls, and says what was rejected", async () => {
    const events: string[] = [];
    const model = () =>
      new MockLanguageModelV4({
        doGenerate: async () => {
          events.push("call");
          return fixture("groq/email-good-en.json") as never;
        },
      });
    const pause = async (ms: number) => void events.push(`wait ${ms}`);
    await expect(runEmailEval([], { EMAIL_EVAL_GO: "yes", AI_ENABLED: "true" }, { log: (line) => void events.push(line), model, pause })).resolves.toBe(0);
    expect(events[0]).toMatch(/^Request hash: [0-9a-f]{10}/);
    expect(events.filter((e) => e === "call" || e.startsWith("wait "))).toEqual(["call", "wait 60000", "call", "wait 60000", "call", "wait 60000", "call", "wait 60000", "call"]); // PF-36: five cases, was four
    expect(events.join("\n")).toContain(`of ${REAL_CASES.length} accepted by our checks`);
    // The English answer for the other cases names another person and company.
    expect(events.join("\n")).toMatch(/\| bakery-de \| de \| rejected \|/);
  });
});
