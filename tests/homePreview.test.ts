import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Landing from "@/app/page";
import { UI } from "@/app/wording";

// PF-68: the picture of the Leads page under the hero looks like the tool. A visitor who clicks "Export" or a row in it must not meet
// nothing: the picture opens the demo (a link on it, whose click area is the whole picture), and its label says so (QA kit, click-path
// pattern 9: looks clickable, isn't).

const html = renderToStaticMarkup(createElement(Landing));
const start = html.indexOf('class="home-preview"');
const area = html.slice(start, html.indexOf("home-base", start));
const link = /<a [^>]*class="[^"]*home-open[^"]*"[^>]*>([^<]*)<\/a>/.exec(area);
const hrefOf = (tag: string) => /href="([^"]*)"/.exec(tag)?.[1];

describe("the picture of the app on the home page", () => {
  it("has a link to the demo on it, in the same box as the picture", () => {
    expect(start).toBeGreaterThan(-1);
    expect(area).toContain("<img");
    expect(area).toContain(`alt="${UI.previewAlt}"`);
    expect(link, "a link on the picture").not.toBeNull();
    expect(hrefOf(link![0])).toBe("/start?example=US");
  });

  it("says on the picture that it opens the demo", () => {
    expect(link![1]).toBe(UI.openDemo);
    expect(UI.openDemo).toBe("Open the demo");
  });

  it("is the same address as the hero's 'Try the demo'", () => {
    const hero = new RegExp(`<a[^>]*>${UI.tryDemo}</a>`).exec(html);
    expect(hrefOf(hero![0])).toBe(hrefOf(link![0]));
  });

  it("has a click area that covers the picture, and does not move under the pointer", () => {
    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toMatch(/\.home-open::after\s*\{[^}]*position:\s*absolute;[^}]*inset:\s*0/);
    expect(css).toMatch(/\.home-open:hover\s*\{[^}]*translate:\s*none/);
    // On the light picture the navy scope's white ring would not show (the keyboard test measures it).
    expect(css).toMatch(/\.home-open:focus-visible\s*\{[^}]*outline-color:\s*var\(--navy-mid\)/);
  });
});
