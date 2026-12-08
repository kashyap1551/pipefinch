import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// One shared style for every dropdown (PF-49): `select.input` in app/globals.css draws the arrow. A page that left the class
// out would get the browser's arrow against the border again, and one that set its own right padding would run its text under ours.

const pages = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? pages(join(folder, entry.name)) : entry.name.endsWith(".tsx") ? [join(folder, entry.name)] : []));

const selects = pages("app").flatMap((file) => (readFileSync(file, "utf8").match(/<select\b[\s\S]*?className="[^"]*"/g) ?? []).map((tag) => ({ file, classes: /className="([^"]*)"$/.exec(tag)![1].split(" ") })));
const written = pages("app").reduce((sum, file) => sum + (readFileSync(file, "utf8").match(/<select\b/g) ?? []).length, 0);

describe("dropdowns", () => {
  it("all of them are read here", () => {
    expect(selects.length).toBe(written);
    expect(written).toBeGreaterThanOrEqual(8);
  });

  it("wear the shared style and set no right padding of their own", () => {
    for (const { file, classes } of selects) {
      expect(classes, file).toContain("input");
      expect(
        classes.filter((name) => /(^|:)(p|px|pr|pe)-|(^|:)(appearance|bg)-/.test(name)),
        file,
      ).toEqual([]);
    }
  });
});
