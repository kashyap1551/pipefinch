import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// PF-62: the README is the first page a visitor reads. Every relative link and picture in it must exist, and every picture must have
// words for a person who cannot see it and be small enough to load at once. Web addresses and anchors are not files.

const MAX_PICTURE_BYTES = 300 * 1024;

/** Both kinds of reference in markdown, with the words of a picture; `![alt](path)` first so that its `](path)` is not read as a link. */
export function referencesIn(markdown: string) {
  const pictures = [...markdown.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)].map(([, alt, path]) => ({ alt, path }));
  const withoutPictures = markdown.replace(/!\[[^\]]*\]\([^)]*\)/g, "");
  const links = [...withoutPictures.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)].map(([, path]) => path);
  return { pictures, links };
}

const isFile = (target: string) => !/^([a-z][a-z0-9+.-]*:|#)/i.test(target);
const pathOf = (target: string) => decodeURIComponent(target.split("#")[0]);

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
    expect(pictures.length).toBeGreaterThanOrEqual(8);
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

  it("starts, in this order, with what it does, the live link, the demo link, a picture and the time to first value", () => {
    const at = (text: string) => {
      const index = readme.indexOf(text);
      expect(index, text).toBeGreaterThan(-1);
      return index;
    };
    const order = [at("https://pipefinch.vercel.app)"), at("https://pipefinch.vercel.app/start?example=US"), at("![")];
    expect(order).toEqual([...order].sort((a, b) => a - b));
    const firstPicture = order[2];
    const firstValue = at("Time to first value");
    expect(firstValue).toBeGreaterThan(firstPicture);
    // All of it above the first heading below the title.
    expect(firstValue).toBeLessThan(readme.indexOf("\n## "));
  });

  it("says what the product was built with", () => {
    expect(readme).toContain("Built with Claude Code");
    expect(links).toEqual(expect.arrayContaining(["docs/rounds/", "docs/DECISIONS.md"]));
  });
});
