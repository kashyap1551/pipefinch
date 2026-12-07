import { describe, expect, it } from "vitest";
import { checkDraft, closingReasons } from "@/lib/email/draftCheck";
import { DRAFT_REASONS } from "@/lib/email/draftMessages";
import { CLOSING_PHRASES } from "@/lib/email/draftWords";
import type { Draft } from "@/lib/email/draftTypes";
import { signDraft } from "@/lib/email/signature";
import { templateDraft } from "@/lib/email/template";
import { bakeryCase, COLDCHAIN_LEAD, coldChainCase, warehouseCase } from "@/lib/eval/emailCases";
import { fixture } from "./helpers";

// PF-37: a draft ends with a closing phrase. Live check 1 of PF-36's rules had one answer (coldchain-en) that ended without one; our
// checks let it through. Everything here is invented; no call is made.

const saved = (name: string): Draft => JSON.parse((fixture(`groq/${name}.json`) as { content: { text: string }[] }).content[0].text);
const noClosing = DRAFT_REASONS.noClosing;

describe("a closing phrase at the end of a draft", () => {
  it("lists the closings the template and the kept prepared drafts use, in lower case", () => {
    expect([...CLOSING_PHRASES]).toEqual(["kind regards", "best regards", "mit freundlichen grüßen", "mit freundlichen grüssen"]);
    expect(templateDraft(COLDCHAIN_LEAD, "en").body).toContain("Kind regards");
    expect(templateDraft(COLDCHAIN_LEAD, "de").body).toContain("Mit freundlichen Grüßen");
  });

  it("refuses the shape of coldchain-en when its closing phrase is left off", () => {
    const good = saved("email-good-coldchain-en");
    expect(checkDraft(good, coldChainCase())).toEqual([]);
    const cut = { ...good, body: good.body.replace(/\n\nKind regards$/, "") };
    expect(cut.body).not.toContain("Kind regards");
    expect(checkDraft(cut, coldChainCase())).toEqual([noClosing]);
  });

  it("keeps a draft that ends with “Kind regards” or “Best regards”, with or without a comma, in any case", () => {
    for (const end of ["Kind regards", "Kind regards,", "kind regards", "KIND REGARDS", "Best regards", "Best regards,"]) {
      expect(closingReasons(`Hello Jane,\n\nWould a call help?\n\n${end}`), end).toEqual([]);
    }
  });

  it("keeps a German draft that ends with “Mit freundlichen Grüßen” (or with ss), with or without a comma", () => {
    for (const end of ["Mit freundlichen Grüßen", "Mit freundlichen Grüßen,", "Mit freundlichen Grüssen", "mit freundlichen grüßen"]) {
      expect(closingReasons(`Guten Tag Max Muster,\n\nHaben Sie Zeit?\n\n${end}`), end).toEqual([]);
    }
    expect(checkDraft(saved("email-good-de"), bakeryCase("de"))).toEqual([]);
  });

  it("refuses a draft that ends with a question, a thank-you, a bare name or nothing like a closing", () => {
    for (const end of ["Would you have 15 minutes for a call next week?", "Thank you.", "Jane", "Regards from Hamburg", "Kindly reply", "Best wishes"]) {
      expect(closingReasons(`Hello Jane,\n\nWe offer lighting.\n\n${end}`), end).toEqual([noClosing]);
    }
    expect(closingReasons("Hello Jane,\n\nWe offer lighting. Kind regards, and a call?")).toEqual([noClosing]); // in the middle of a line, not at its start
  });

  it("does not count a closing phrase that stands higher up, above a long ending", () => {
    expect(closingReasons("Hello Jane,\n\nKind regards\n\nPS one\n\nPS two")).toEqual([noClosing]);
  });

  it("lets a name stand under the closing phrase: the template's placeholder, and the user's own after the answer", () => {
    expect(closingReasons("Hello Jane,\n\nKind regards\n[Your name]")).toEqual([]);
    const signed = signDraft(saved("email-good-en"), "en", "Chinmay Sample");
    expect(signed.body.endsWith("Kind regards\nChinmay Sample")).toBe(true);
    expect(closingReasons(signed.body)).toEqual([]);
  });

  it("keeps the template in both languages, with and without a name", () => {
    for (const language of ["en", "de"] as const) {
      const input = { ...coldChainCase(), language };
      const template = templateDraft(COLDCHAIN_LEAD, language);
      expect(checkDraft(template, input).filter((reason) => reason === noClosing)).toEqual([]);
      expect(closingReasons(signDraft(template, language, "Chinmay Sample").body)).toEqual([]);
    }
  });

  it("says nothing about the case when the closing is there, and an empty body keeps its own reason", () => {
    expect(checkDraft(saved("email-good-en"), warehouseCase("en"))).toEqual([]);
    expect(checkDraft({ subject: "A question", body: "  ", factsUsed: [] }, warehouseCase("en"))).toEqual([DRAFT_REASONS.empty]);
  });
});
