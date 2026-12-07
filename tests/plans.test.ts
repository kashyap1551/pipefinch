import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Footer } from "@/app/Footer";
import Landing from "@/app/page";
import PlansPage from "@/app/plans/page";
import { PLANS } from "@/app/plans/text";
import { UI } from "@/app/wording";
import { EXPORT_TARGETS } from "@/lib/csv/export";
import { EXAMPLES } from "@/lib/demo/examples";

const [free, pro] = PLANS.plans;
const sentences = [PLANS.title, PLANS.heading, PLANS.intro, ...PLANS.plans.flatMap((plan) => [plan.heading, ...plan.items])];
const plain = (html: string) => html.replaceAll("&#x27;", "'").replaceAll("&quot;", '"');

describe("the plans page", () => {
  it("says first that the prices are planned and nothing is for sale", () => {
    expect(PLANS.intro).toBe("Planned prices. Nothing is for sale; this page shows how Pipefinch could earn money.");
  });

  it("has two columns: the free demo, and Pro at a planned €29", () => {
    expect(PLANS.plans).toHaveLength(2);
    expect(free.heading).toBe("Free (the demo)");
    expect(pro.heading).toBe("Pro, €29 per user per month (planned)");
  });

  // "Do not promise anything the code does not have" (round file PF-25).
  it("names no export the code does not have, and counts the example countries right", () => {
    const line = free.items.find((item) => item.includes("CSV"))!;
    const names = { hubspot: UI.hubspot, pipedrive: UI.pipedrive };
    for (const target of EXPORT_TARGETS) expect(line).toContain(names[target]);
    expect(sentences.join(" ")).not.toContain("Apollo");
    expect(EXAMPLES).toHaveLength(5);
    expect(free.items.join(" ")).toContain("five example countries");
  });

  // PF-27: what the demo has today is in Free; Pro holds the three live features. PF-28: and says first that it includes Free.
  it("gives to Free what the demo has today, and to Pro everything in Free and three things more", () => {
    for (const has of ["Send to my CRM", "Saved lists", "An outreach board in your browser"]) {
      expect(free.items).toContain(has);
      expect(pro.items).not.toContain(has);
    }
    expect(pro.items).toEqual([
      "Everything in Free, and:",
      "Live lead search for your own customer profile",
      "Email lookup",
      "An AI first email for any lead, checked by code; if a draft fails the check, you get a template instead",
    ]);
  });

  it("lists bring-your-own-key after Pro, as planned only, in the owner's words", () => {
    expect(PLANS.own).toBe("Bring your own key (planned): use your own People Data Labs or Hunter key, within your own credits.");
    const html = plain(renderToStaticMarkup(createElement(PlansPage)));
    expect(html.indexOf(PLANS.own)).toBeGreaterThan(html.indexOf(pro.heading));
    expect(html).toContain(PLANS.intro); // the page still says nothing is for sale
    const rows = readFileSync("docs/WORDING.md", "utf8").split("\n");
    expect(rows.some((row) => row.startsWith("| APPROVED (2026-12-07, PF-41 round file") && row.includes(PLANS.own))).toBe(true);
  });

  it("does not promise an AI email where a rejected draft becomes a template", () => {
    expect(pro.items.find((item) => item.includes("AI first email"))).toContain("template");
  });

  it("shows every one of its sentences", () => {
    const html = plain(renderToStaticMarkup(createElement(PlansPage)));
    for (const sentence of [PLANS.heading, PLANS.intro, ...PLANS.plans.flatMap((plan) => [plan.heading, ...plan.items])]) expect(html).toContain(sentence);
  });

  it("has nothing to press or fill in but the frame's own buttons, and no code that could send", () => {
    const main = renderToStaticMarkup(createElement(PlansPage)).split("<main")[1];
    expect(main).not.toMatch(/<(form|button|input|select|textarea|a)\b/);
    for (const file of ["app/plans/page.tsx", "app/plans/text.ts"]) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/"use client"|\bfetch\s*\(|\bpost\b|sendBeacon|XMLHttpRequest|process\.env/);
    }
  });

  it("is listed in docs/WORDING.md sentence by sentence, as approved by the owner", () => {
    const rows = readFileSync("docs/WORDING.md", "utf8").split("\n");
    for (const sentence of sentences) expect(rows.some((row) => row.startsWith("| APPROVED (2026-12-05)") && row.includes(sentence)), sentence).toBe(true);
  });
});

describe("the way to the plans page", () => {
  const link = (label: string) => new RegExp(`<a[^>]*href="/plans"[^>]*>${label}</a>`);

  it("is in the footer", () => {
    expect(renderToStaticMarkup(createElement(Footer))).toMatch(link(UI.footerPlans));
  });

  it("is on the first page, after 'View on GitHub'", () => {
    const html = renderToStaticMarkup(createElement(Landing)).split("<main")[1];
    expect(html).toMatch(link(UI.landingPlans));
    expect(html.indexOf('href="/plans"')).toBeGreaterThan(html.indexOf(UI.viewGitHub));
  });
});
