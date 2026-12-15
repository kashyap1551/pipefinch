import { describe, expect, it } from "vitest";
import { checkBrief, type BriefAnswer } from "@/lib/research/brief";
import { findQuote, type Refusal } from "@/lib/research/quote";
import { checkSignals, type SignalsAnswer } from "@/lib/research/signals";
import type { Page } from "@/lib/research/site";
import { exampleLead } from "./helpers";

// PF-85, "Reasons that were thrown away". PF-82's real run lost true reasons: open jobs listed on an About page (refused as "only a
// menu label") and release notes and a new listing (no word for their kind). The shapes below are those lines; the company, its
// pages and every address are invented ("Sample Soft", example.com).

const HOME = "https://samplesoft.example.com/";
const ABOUT = "https://samplesoft.example.com/about";
const JOBS = "https://samplesoft.example.com/careers";
const NAME = "Sample Soft";

const JOB_A = "Lead Security Engineer Apply";
const JOB_B = "Engineering Manager, Growth Express interest";
const about: Page = {
  url: ABOUT,
  kind: "about",
  text: `We build invented software for teams.\n${JOB_A}\n${JOB_B}\nSee open positions\nJoin our team\nCareers\nSenior Sales Manager`,
  labels: [JOB_A, JOB_B, "See open positions", "Join our team", "Careers", "Senior Sales Manager"],
};
const careers: Page = { url: JOBS, kind: "careers", text: "Open roles\nAccount Executive\nSee open positions\nCareers", labels: ["Account Executive", "See open positions", "Careers"] };
const home: Page = { url: HOME, kind: "home", text: "Senior Sales Manager\nWe build invented software.", labels: ["Senior Sales Manager"] };

const check = (type: SignalsAnswer["signals"][number]["type"], quote: string, page: Page, refused: Refusal[] = []) =>
  checkSignals({ signals: [{ type, quote, url: page.url }] }, [page], NAME, (r) => refused.push(r)).signals.map((s) => s.type);

describe("1. an open job is a hiring reason, with the job title as its quote", () => {
  it.each([JOB_A, JOB_B])("counts a job's line on the About page: %s", (line) => {
    expect(check("hiring", line, about)).toEqual(["hiring"]);
  });

  it("counts the title alone when the line that holds it says to apply", () => {
    expect(check("hiring", "Lead Security Engineer", about)).toEqual(["hiring"]);
    expect(check("hiring", "Engineering Manager, Growth", about)).toEqual(["hiring"]);
  });

  it("counts a role's title listed on the careers page", () => {
    expect(check("hiring", "Account Executive", careers)).toEqual(["hiring"]);
  });

  it("names a sales job as one", () => {
    const page: Page = { ...about, text: "Sales Development Representative Apply", labels: ["Sales Development Representative Apply"] };
    expect(check("hiring_sales", "Sales Development Representative Apply", page)).toEqual(["hiring_sales"]);
  });

  it("counts the German line of a job advert too", () => {
    const page: Page = { url: JOBS, kind: "careers", text: "Vertriebsmitarbeiter (m/w/d) Jetzt bewerben", labels: ["Vertriebsmitarbeiter (m/w/d) Jetzt bewerben"] };
    expect(check("hiring_sales", "Vertriebsmitarbeiter (m/w/d) Jetzt bewerben", page)).toEqual(["hiring_sales"]);
  });

  it("still refuses what only points to jobs", () => {
    for (const label of ["See open positions", "Join our team", "Careers"]) {
      const refused: Refusal[] = [];
      expect(check("hiring", label, careers, refused)).toEqual([]);
      expect(refused).toHaveLength(1);
    }
  });

  it("still refuses a role's name that is only a menu entry on a page that lists no jobs", () => {
    const refused: Refusal[] = [];
    expect(check("hiring", "Senior Sales Manager", home, refused)).toEqual([]);
    expect(refused[0].rule).toMatch(/menu label/);
    // ...also on the About page, where nothing says to apply.
    expect(check("hiring", "Senior Sales Manager", about)).toEqual([]);
  });

  it("does not let the exception loosen the rule for any other kind", () => {
    const refused: Refusal[] = [];
    expect(check("new_product", JOB_A, about, refused)).toEqual([]);
    expect(refused[0].rule).toMatch(/menu label/);
    expect(findQuote(JOB_A, ABOUT, [about]).page).toBeNull();
  });

  it("still needs the words to be on the page it names", () => {
    const refused: Refusal[] = [];
    expect(check("hiring", "Lead Security Engineer Apply today", about, refused)).toEqual([]);
    expect(refused[0].rule).toMatch(/not on the page/);
  });
});

describe("2. release notes and new features are launches", () => {
  const releases = [
    "Sample Soft v7.0 Sample Soft Events, Discover, Desktop app, Video update, & more... Nov 16",
    "Sample Soft v6.9 Workflows 2.0, Assistant back in the app store, Troubleshooter 2.0 & more Sep 15",
    "Release notes: faster imports and a new export for every team",
    "Changelog: 14 fixes for the booking page and the API",
    "Sample Soft now supports single sign-on for every team.",
    "We just shipped a calendar for shared inboxes.",
    "Reply templates are rolled out to all plans this week.",
  ];
  it.each(releases)("counts: %s", (quote) => {
    const page: Page = { url: ABOUT, kind: "about", text: `${quote}\nAn invented page of text to read here.` };
    expect(check("new_product", quote, page)).toEqual(["new_product"]);
  });

  it.each([
    "Please update your browser to see this page properly.",
    "We update our prices once a year, in January, for every team.",
    "Our platform helps teams to schedule meetings every day.",
    "Version control for every team that builds software together.",
  ])("does not count what has always been true or says nothing is new: %s", (quote) => {
    const page: Page = { url: ABOUT, kind: "about", text: `${quote}\nAn invented page of text to read here.` };
    const refused: Refusal[] = [];
    expect(check("new_product", quote, page, refused)).toEqual([]);
    expect(refused[0].rule).toMatch(/No word in the quote for its kind/);
  });
});

describe("3. a new connection or a partner is a reason", () => {
  const counts = [
    ["new_product", "Connect Sample Soft to Claude or ChatGPT and manage your whole workflow from a conversation."],
    ["partnership", "Dover is now in the Sample Soft App Store: book interviews on your page, track them in Dover"],
    ["partnership", "Sample Soft and Bechtle announce a partnership for the sale of Sample Soft ONE"],
    ["new_product", "Sample Soft now integrates with Slack and Notion for every plan."],
  ] as const;
  it.each(counts)("counts (%s): %s", (type, quote) => {
    const page: Page = { url: ABOUT, kind: "about", text: `${quote}\nAn invented page of text to read here.` };
    expect(check(type, quote, page).length).toBe(1);
  });

  it.each([
    ["new_product", "Connect your tools to your account and manage everything in one place."],
    ["partnership", "Sample Soft is now in the App Store for every team that wants it."],
    ["partnership", "Sample Soft connects to hundreds of tools your team already uses."],
    ["partnership", "Our App Store has more than 400 apps to choose from, every one reviewed."],
  ] as const)("does not count what is neither new nor named (%s): %s", (type, quote) => {
    const page: Page = { url: ABOUT, kind: "about", text: `${quote}\nAn invented page of text to read here.` };
    expect(check(type, quote, page)).toEqual([]);
  });
});

describe("4. a number or a name must still be in the quote", () => {
  const sources = { sellerDescription: "We sell an invented support assistant to software companies.", lead: { ...exampleLead(), company: { ...exampleLead().company, name: NAME, domain: "samplesoft.example.com" } } };
  const empty: BriefAnswer = { whatTheyDo: [], pains: [], questions: [], openers: [] };
  const SENTENCE = "We are hiring a Lead Security Engineer for the security team.";
  const page: Page = { url: ABOUT, kind: "about", text: `${SENTENCE}\n${JOB_A}`, labels: [JOB_A] };
  const openers = (list: string[], quote = SENTENCE) => checkBrief({ ...empty, openers: list.map((text) => ({ text, quote, url: ABOUT })) }, [page], sources);

  it("keeps a sentence the quote bears out and drops one with a number the quote lacks", () => {
    const { brief, dropped } = openers(["I saw you are hiring a Lead Security Engineer.", "I saw you are hiring 14 engineers, a Lead Security Engineer among them."]);
    expect(brief?.openers.map((o) => o.text)).toEqual(["I saw you are hiring a Lead Security Engineer."]);
    expect(dropped.some((d) => d.includes("14"))).toBe(true);
  });

  it("keeps the menu rule for the brief's own quotes: a job's line is a reason to call, not a fact of the brief", () => {
    const refused: Refusal[] = [];
    const { brief } = checkBrief({ ...empty, openers: [{ text: "I saw you are hiring a Lead Security Engineer.", quote: JOB_A, url: ABOUT }] }, [page], sources, (r) => refused.push(r));
    expect(brief?.openers ?? []).toEqual([]);
    expect(refused[0].rule).toMatch(/menu label/);
  });
});
