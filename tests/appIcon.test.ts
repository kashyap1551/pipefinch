import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// PF-51: the browser tab shows Pipefinch's own mark, the sidebar tile (node_modules/next/dist/docs/app/api-reference/
// file-conventions/metadata/app-icons.md). The tags in the page's head are checked in a browser by e2e/pf51.e2e.ts.

const css = readFileSync("app/globals.css", "utf8");
const accent = /\n:root \{[^}]*?--accent:\s*(#[0-9a-f]{6});/.exec(css)![1];

describe("the tab icon", () => {
  it("is not Next.js's default any more", () => {
    expect(existsSync("app/favicon.ico")).toBe(false);
  });

  it("is the sidebar's tile: the accent, and on it the sidebar's mark in white", () => {
    const svg = readFileSync("app/icon.svg", "utf8");
    const mark = /\bmark: "([^"]+)"/.exec(readFileSync("app/icons.tsx", "utf8"))![1];
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain(`fill="${accent}"`);
    expect(svg).toContain(`d="${mark}"`);
    expect(svg).toContain('stroke="#ffffff"');
    // Nothing is asked of another file or host.
    expect(svg).not.toMatch(/href=|url\(/);
  });

  it("has a PNG of 180 by 180 for a phone's home screen", () => {
    const png = readFileSync("app/apple-icon.png");
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([180, 180]);
  });
});
