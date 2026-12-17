import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isRepositoryPath as isFile, pathOf, referencesIn } from "./support/markdown";

// PF-62: the README is the first page a visitor reads. Every relative link and picture in it must exist, and every picture must have
// words for a person who cannot see it and be small enough to load at once. Web addresses and anchors are not files.

const MAX_PICTURE_BYTES = 300 * 1024;

describe("referencesIn", () => {
  it("tells a picture from a link and reads the words of a picture", () => {
    const found = referencesIn("![A table](docs/img/a.png) and [the plan](docs/PLAN.md) and ![](docs/img/b.png)");
    expect(found.pictures).toEqual([
      { alt: "A table", path: "docs/img/a.png" },
      { alt: "", path: "docs/img/b.png" },
    ]);
    expect(found.links).toEqual(["docs/PLAN.md"]);
  });
});

describe("the README, checked inside the repository", () => {
  const readme = readFileSync("README.md", "utf8");
  const { pictures, links } = referencesIn(readme);

  it("finds something to check, so that the checks below cannot pass by finding nothing", () => {
    expect(pictures.length).toBeGreaterThanOrEqual(1);
    expect(links.filter(isFile)).toEqual(expect.arrayContaining(["docs/DECISIONS.md", "docs/rounds/"]));
  });

  it("links only to files and folders that exist", () => {
    for (const target of links.filter(isFile)) {
      expect(target, "private/ is not on GitHub").not.toMatch(/^(\.\.|private)([\\/]|$)/);
      expect(existsSync(pathOf(target)), target).toBe(true);
    }
  });

  it("shows only pictures that exist, each with words for it, each under 300 KB", () => {
    for (const { alt, path } of pictures) {
      expect(isFile(path), `${path} is a web address`).toBe(true);
      expect(existsSync(pathOf(path)), `${path} is missing`).toBe(true);
      expect(alt.trim().length, `${path} has no alt text`).toBeGreaterThan(10);
      const size = statSync(join(pathOf(path))).size;
      expect(size, `${path} is ${Math.round(size / 1024)} KB`).toBeLessThanOrEqual(MAX_PICTURE_BYTES);
    }
  });

  it("shows no picture twice", () => {
    const paths = pictures.map((p) => p.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  // SHOWCASE-1 (the owner): the main screen above the first heading, and a second picture for what is new.
  // Then (the reviewer): a framed mockup right under the one-line pitch, above the links.
  it("starts, in this order, with the name, a sentence, the mockup, the links, and the main screen, all above the first heading", () => {
    const at = (text: string) => {
      const index = readme.indexOf(text);
      expect(index, text).toBeGreaterThan(-1);
      return index;
    };
    const order = [at("# Pipefinch"), at("docs/pictures/current/landing-desktop.jpg"), at("[Live site](https://pipefinch.vercel.app)"), at("[Demo, no sign-up](https://pipefinch.vercel.app/start?example=US)"), at("docs/pictures/current/leads-desktop.jpg")];
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order[4]).toBeLessThan(readme.indexOf("\n## "));
    expect(pictures.map((p) => p.path)).toEqual(["docs/pictures/current/landing-desktop.jpg", "docs/pictures/current/leads-desktop.jpg", "docs/pictures/current/draft-desktop.jpg"]);
    expect(readme.indexOf("draft-desktop.jpg")).toBeGreaterThan(at("## What is new in this version"));
  });

  it("is short: 120 lines or fewer, and what was cut lives in docs/DETAILS.md", () => {
    expect(readme.trimEnd().split("\n").length).toBeLessThanOrEqual(120);
    expect(links).toContain("docs/DETAILS.md");
  });

  it("ends with who built it, and says with what", () => {
    const last = readme.trimEnd().split("\n").at(-1)!;
    expect(last).toBe("Built by Chinmay Kashyap as a product portfolio project, with Claude Code as the builder.");
  });

  it("links the rounds and the decisions", () => {
    expect(links).toEqual(expect.arrayContaining(["docs/rounds/", "docs/DECISIONS.md"]));
  });
});

// PF-65: the long README moved to docs/DETAILS.md. Its links and pictures are relative to docs/, and must resolve too.
describe("docs/DETAILS.md, the README as it was before PF-65", () => {
  const details = readFileSync("docs/DETAILS.md", "utf8");
  const { pictures, links } = referencesIn(details);

  it("kept the sections that were cut from the README", () => {
    for (const heading of ["## What works in the demo", "## How it works", "## Tech stack", "## How quality is kept", "## The honest limits", "## Run it locally", "## Credits"]) {
      expect(details, heading).toContain(heading);
    }
  });

  it("shows the ten other pictures, each with words, under 300 KB, and links only to what exists", () => {
    expect(pictures.map((p) => p.path.replace(/^img\//, ""))).toEqual(
      ["first-page.jpg", "start.png", "leads.png", "lead-draft.jpg", "leads-dark.png", "first-page-phone.png", "leads-phone.png", "leads-phone-dark.png", "lead-draft-phone.png", "lead-draft-phone-dark.png"],
    );
    for (const { alt, path } of pictures) {
      expect(alt.trim().length, `${path} has no alt text`).toBeGreaterThan(10);
      expect(existsSync(join("docs", pathOf(path))), path).toBe(true);
      expect(statSync(join("docs", pathOf(path))).size, path).toBeLessThanOrEqual(MAX_PICTURE_BYTES);
    }
    for (const target of links.filter(isFile)) expect(existsSync(join("docs", pathOf(target))) || existsSync(pathOf(target)), target).toBe(true);
  });
});
