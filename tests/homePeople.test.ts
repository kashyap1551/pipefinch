import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { exampleRanking } from "@/app/exampleRanking";
import { homePeople, initials } from "@/app/home/people";
import Landing from "@/app/page";
import { PLANS } from "@/app/plans/text";
import { plainReason } from "@/app/results/plainReason";
import { UI } from "@/app/wording";
import { FIT_NAMES } from "@/lib/ranking/fitNames";

// PF-55: every person, role and tag on the home page comes from the example list, by code. The page is drawn here from a list whose
// names, titles and companies are replaced by words that stand nowhere in the code: anything typed into the page shows up as a
// mismatch.

vi.mock("@/app/exampleRanking", async (original) => {
  const real = await original<typeof import("@/app/exampleRanking")>();
  return {
    exampleRanking: () => {
      const ranking = real.exampleRanking();
      return {
        ...ranking,
        ranked: ranking.ranked.map((item, i) => ({
          ...item,
          lead: {
            ...item.lead,
            person: { ...item.lead.person, fullName: `Zed${i} Quill${i}`, jobTitle: `Keeper ${i} of Operations` },
            company: { ...item.lead.company, name: `Placeholder Works ${i}` },
          },
        })),
      };
    },
  };
});

const list = exampleRanking().ranked;
const html = renderToStaticMarkup(createElement(Landing));

/** The words of one piece of markup, in order, one entry for each run of text. */
const words = (markup: string) =>
  markup
    .split(/<[^>]*>/)
    .map((run) => run.trim())
    .filter(Boolean);
const found = (pattern: RegExp) => [...html.matchAll(pattern)].map((match) => words(match[1]));

describe("the initials", () => {
  it("are the first letters of the first and the last name", () => {
    expect(initials("Taylor Example")).toBe("TE");
    expect(initials("ana de silva")).toBe("AS");
    expect(initials("  Cher ")).toBe("C");
  });
});

describe("who the home page shows", () => {
  const people = homePeople(list);

  it("puts the three best leads in the headline", () => {
    expect(people.faces).toEqual(list.slice(0, 3));
  });

  it("gives the two chips to the first Strong and the first Medium lead", () => {
    expect(people.chips.map((item) => item.fit)).toEqual(["high", "medium"]);
    expect(people.chips).toEqual([list.find((r) => r.fit === "high"), list.find((r) => r.fit === "medium")]);
  });

  it("shows one card for each level, with the reason that decides it: the first point not met, or the buyer role", () => {
    expect(people.cards.map(({ item }) => item.fit)).toEqual(["high", "medium", "low"]);
    for (const { item, reason } of people.cards) {
      expect(item).toBe(list.find((r) => r.fit === item.fit));
      expect(item.reasons).toContain(reason);
      if (item.fit === "high") expect(reason.criterion).toBe("role");
      else expect(reason).toBe(item.reasons.find((r) => r.outcome !== "met"));
    }
  });

  it("leaves out a level the list does not hold", () => {
    const none = homePeople(list.filter((r) => r.fit !== "medium"));
    expect(none.chips.map((item) => item.fit)).toEqual(["high"]);
    expect(none.cards.map(({ item }) => item.fit)).toEqual(["high", "low"]);
  });
});

describe("the home page, drawn", () => {
  const people = homePeople(list);

  it("has the three faces' initials, from the list, hidden from screen readers", () => {
    expect([...html.matchAll(/<span data-face="true"[^>]*>([^<]*)<\/span>/g)].map((m) => m[1])).toEqual(people.faces.map((r) => initials(r.lead.person.fullName)));
    expect(html).toMatch(/<span aria-hidden="true" class="home-faces"/);
  });

  it("has two chips whose every word is a lead's: initials, name, role and fit", () => {
    expect(found(/<p data-chip="true"[^>]*>(.*?)<\/p>/g)).toEqual(
      people.chips.map(({ lead, fit }) => [initials(lead.person.fullName), lead.person.fullName, lead.person.jobTitle, FIT_NAMES[fit]]),
    );
  });

  it("has lead cards whose person, role, company, tag and reason are the list's", () => {
    const cards = found(/<li data-lead-card="true"[^>]*>(.*?)<\/li>/g);
    expect(cards.map((card) => card.slice(0, 5))).toEqual(
      people.cards.map(({ item: { lead, fit }, reason }) => [
        initials(lead.person.fullName),
        lead.person.fullName,
        FIT_NAMES[fit],
        `${lead.person.jobTitle}, ${lead.company.name}`,
        plainReason(reason),
      ]),
    );
  });

  it("keeps the approved headline, whole, around the faces", () => {
    const heading = /<h1[^>]*>(.*?)<\/h1>/.exec(html)![1];
    const spoken = heading.replace(/<span aria-hidden="true".*<\/span><\/span>/, "").replace(/<[^>]*>/g, "");
    expect(spoken.replace(/\s+/g, " ").trim()).toBe(UI.landingPromise);
  });

  it("puts only approved sentences in the navy band", () => {
    const band = /<section data-band="true"[^>]*>(.*?)<\/section>/.exec(html)![1];
    const facts = words(band).map((fact) => fact.replaceAll("&quot;", '"').replaceAll("&#x27;", "'"));
    expect(facts).toEqual([PLANS.plans[0].items[1], UI.ruleEvidence, UI.outreachNote]);
    const approved = readFileSync("docs/WORDING.md", "utf8").split("\n").filter((row) => row.startsWith("| APPROVED"));
    for (const fact of facts) expect(approved.some((row) => row.includes(fact)), fact).toBe(true);
  });
});
