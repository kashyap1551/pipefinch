import type { Signal } from "./signals";
import type { Page } from "./site";

// What is sent besides the instructions. The person's name is never part of it. Pure.

/** A value that cannot open or close one of our markers. */
const inside = (text: string) => text.replace(/[<>]/g, " ");
const oneLine = (text: string) => inside(text).replace(/\s+/g, " ").trim();

export const pagesBlock = (pages: readonly Page[]) => pages.map((page) => `<page url="${oneLine(page.url).replace(/"/g, "%22")}" kind="${page.kind}">\n${inside(page.text)}\n</page>`).join("\n");

export const buildResearchPrompt = (companyName: string, pages: readonly Page[]): string => `<company>${oneLine(companyName)}</company>\n${pagesBlock(pages)}`;

export type BriefPromptParts = { companyName: string; sellerDescription: string; jobTitle: string | null; signals: readonly Signal[]; pages: readonly Page[] };

export function buildBriefPrompt({ companyName, sellerDescription, jobTitle, signals, pages }: BriefPromptParts): string {
  const reasons = signals.map((s) => `${s.type}: "${oneLine(s.quote)}" (${oneLine(s.url)})`);
  return [
    `<company>${oneLine(companyName)}</company>`,
    `<seller>\n${inside(sellerDescription.trim())}\n</seller>`,
    `<buyer>${jobTitle ? oneLine(jobTitle) : "not known"}</buyer>`,
    `<reasons_to_call>\n${reasons.join("\n") || "none found"}\n</reasons_to_call>`,
    pagesBlock(pages),
  ].join("\n");
}
