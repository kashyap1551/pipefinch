import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { UI } from "@/app/wording";
import { PRIVACY } from "@/app/privacy/text";
import { ACCESS_WHERE, CONTACT_EMAIL } from "@/lib/access/where";
import { PROFILE_MESSAGES } from "@/lib/icp/messages";
import { RESEARCH_MESSAGES } from "@/lib/research/messages";
import { APP_MESSAGES } from "@/lib/search/messages";

// PF-101 (UX-1): one wording for where the access code is to be had, and no word about a CV in it. The address is the owner's own,
// written in parts (tests/repoRules.test.ts).

const address = ["contact", ["chinmaykashyap", "com"].join(".")].join("@");
const CV = /\bCV\b|curriculum vitae|résumé|resume/i;

/** Every file of the product that a visitor can read: the app, the libraries, the README and the docs that the site shows. */
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === "node_modules" || name === ".next") return [];
    return statSync(path).isDirectory() ? files(path) : /\.(ts|tsx|md|json)$/.test(name) ? [path] : [];
  });
}

describe("the sentence about where to get the code", () => {
  it("is exactly: Needs an access code. Ask for one at the address", () => {
    expect(ACCESS_WHERE).toBe(`Needs an access code. Ask for one at ${address}.`);
    expect(UI.ownerWhere).toBe(ACCESS_WHERE);
  });

  it("is the hero note's last sentence too, under both buttons", () => {
    expect(UI.landingNote).toBe(`The demo uses invented people and companies and needs no code. Finding real leads needs an access code. Ask for one at ${address}.`);
    expect(CONTACT_EMAIL).toBe(address);
  });

  it("is the nav item's label: Enter access code", () => {
    expect(UI.landingAccess).toBe("Enter access code");
  });
});

describe("no word about a CV in any text about the access code", () => {
  const texts: Record<string, string> = {
    "ACCESS_WHERE": ACCESS_WHERE,
    ...Object.fromEntries(Object.entries(UI).filter(([, v]) => typeof v === "string").map(([k, v]) => [`UI.${k}`, v as string])),
    ...Object.fromEntries(Object.entries(APP_MESSAGES).map(([k, v]) => [`app.${k}`, v])),
    ...Object.fromEntries(Object.entries(PROFILE_MESSAGES).map(([k, v]) => [`profile.${k}`, v])),
    ...Object.fromEntries(Object.entries(RESEARCH_MESSAGES).map(([k, v]) => [`research.${k}`, v])),
    ...Object.fromEntries(PRIVACY.sections.flatMap((s, i) => s.lines.map((line, j) => [`privacy.${i}.${j}`, line]))),
  };

  it("holds for every sentence of the app that speaks of the code", () => {
    const about = Object.entries(texts).filter(([, text]) => /access code|wrong codes|\bcode\b/i.test(text));
    expect(about.length).toBeGreaterThan(5);
    for (const [key, text] of about) expect(text, key).not.toMatch(CV);
  });

  it("holds for every line of the source and the README that speaks of the code", () => {
    const here = process.cwd();
    const all = [...files(join(here, "app")), ...files(join(here, "lib")), join(here, "README.md"), join(here, "docs", "HANDOFF.md")];
    const hits: string[] = [];
    for (const path of all) {
      readFileSync(path, "utf8")
        .split("\n")
        .forEach((line, i) => {
          // The line that holds this very rule in a comment is not text of the product.
          if (/access code|access-code|accessCode|\bcode box\b/i.test(line) && CV.test(line) && !/no word about a CV/i.test(line)) hits.push(`${path.slice(here.length + 1)}:${i + 1}: ${line.trim().slice(0, 120)}`);
        });
    }
    expect(hits).toEqual([]);
  });

  it("holds for Chinmay's CV anywhere in the app, its libraries and the README", () => {
    const here = process.cwd();
    const all = [...files(join(here, "app")), ...files(join(here, "lib")), join(here, "README.md")];
    const hits = all.filter((path) => /Chinmay.s CV/.test(readFileSync(path, "utf8"))).map((p) => p.slice(here.length + 1));
    expect(hits).toEqual([]);
  });
});
