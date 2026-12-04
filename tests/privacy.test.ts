import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Footer } from "@/app/Footer";
import PrivacyPage from "@/app/privacy/page";
import { PRIVACY } from "@/app/privacy/text";
import { UI } from "@/app/wording";
import { DRAFT_FIELDS } from "@/lib/email/draftTypes";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));

const sentences = [PRIVACY.title, PRIVACY.heading, PRIVACY.intro, ...PRIVACY.sections.flatMap((s) => [s.heading, ...s.lines])];
const text = sentences.join(" ");

/** What the code can call, by the address or the AI library it is written with. A new one needs a name here and on the page. */
const SERVICE_NAMES: Record<string, string> = {
  "api.peopledatalabs.com": "People Data Labs",
  "api.hunter.io": "Hunter",
  "@ai-sdk/groq": "Groq",
};

function servicesInCode(): string[] {
  const code = [...files("lib"), ...files("app")].filter((f) => /\.tsx?$/.test(f)).map((f) => readFileSync(f, "utf8")).join("\n");
  const hosts = [...code.matchAll(/["'`](?:https:\/\/)?(api\.[a-z0-9-]+\.(?:com|io))\b/g)].map((m) => m[1]);
  const aiLibraries = [...code.matchAll(/from "(@ai-sdk\/[a-z-]+)"/g)].map((m) => m[1]);
  return [...new Set([...hosts, ...aiLibraries])].sort();
}

describe("the privacy page", () => {
  it("names every service the code calls", () => {
    const found = servicesInCode();
    expect(found).toEqual(Object.keys(SERVICE_NAMES).sort());
    const html = renderToStaticMarkup(createElement(PrivacyPage));
    for (const service of found) expect(html, service).toContain(SERVICE_NAMES[service]);
  });

  it("shows every one of its sentences", () => {
    const html = renderToStaticMarkup(createElement(PrivacyPage)).replaceAll("&#x27;", "'").replaceAll("&quot;", '"');
    for (const sentence of [PRIVACY.heading, PRIVACY.intro, ...PRIVACY.sections.flatMap((s) => [s.heading, ...s.lines])]) expect(html).toContain(sentence);
  });

  it("tells what goes to the AI for a draft, fact by fact", () => {
    // The page speaks of these; a new fact sent to the AI must be added to the sentence and to this list.
    expect([...DRAFT_FIELDS]).toEqual([
      "person.fullName",
      "person.firstName",
      "person.lastName",
      "person.jobTitle",
      "person.role",
      "person.levels",
      "company.name",
      "company.sizeRange",
      "company.industry",
      "company.hqCountry",
      "company.hqCity",
    ]);
    expect(text).toContain("name, job title, role, level, company name, company size, industry and headquarters");
  });

  it("makes no legal or compliance claim, here or anywhere on the screens", () => {
    for (const sentence of [...sentences, ...Object.values(UI)]) expect(sentence).not.toMatch(/gdpr|dsgvo|complian|certifi|\bsecure(ly)?\b|guarantee/i);
  });

  it("is listed in docs/WORDING.md sentence by sentence", () => {
    const list = readFileSync("docs/WORDING.md", "utf8");
    for (const sentence of sentences) expect(list, sentence).toContain(sentence);
  });
});

describe("the footer", () => {
  it("links to the privacy page", () => {
    const html = renderToStaticMarkup(createElement(Footer));
    expect(html).toMatch(new RegExp(`<a[^>]*href="/privacy"[^>]*>${UI.footerPrivacy}</a>`));
  });

  it("is part of the one layout every page has", () => {
    expect(readFileSync("app/layout.tsx", "utf8")).toContain("<Footer />");
    expect(files("app").filter((f) => f.endsWith("layout.tsx"))).toEqual([join("app", "layout.tsx")]);
  });
});
