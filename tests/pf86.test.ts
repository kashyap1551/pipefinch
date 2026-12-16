import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { exportFileName, exportSaid } from "@/app/results/exportSaid";
import { UI } from "@/app/wording";
import { EXPORT_TARGETS } from "@/lib/csv/export";

// PF-86: the logic behind the fixes of a seller's walk. The screens themselves are tried in e2e/pf86.e2e.ts.

describe("what the page says after a download (PF-86, issue 1)", () => {
  it("names the file for each CRM, as the browser saves it", () => {
    expect(EXPORT_TARGETS.map(exportFileName)).toEqual(EXPORT_TARGETS.map((to) => `pipefinch-${to}.csv`));
  });

  it("says the file and how many leads are in it", () => {
    expect(exportSaid("hubspot", 8)).toBe("Downloaded pipefinch-hubspot.csv. Leads in it: 8.");
    expect(exportSaid("pipedrive", 1)).toBe("Downloaded pipefinch-pipedrive.csv. Leads in it: 1.");
  });

  it("leaves no placeholder unfilled", () => {
    for (const to of EXPORT_TARGETS) expect(exportSaid(to, 3)).not.toMatch(/[{}]/);
  });
});

describe("the new sentences (PF-86)", () => {
  const sentences = [UI.exported, UI.profileBelow, UI.landingDemoStep, UI.descriptionNoAi, UI.draftNoName, UI.draftNoNameLink];
  const list = readFileSync("docs/WORDING.md", "utf8");

  it("are each in docs/WORDING.md, approved by the reviewer on 2026-12-16 (was DRAFT, PF-86; PF-93)", () => {
    for (const sentence of sentences) {
      const row = list.split("\n").find((line) => line.startsWith("|") && line.includes(`| ${sentence} |`));
      expect(row, sentence).toBeDefined();
      expect(row, sentence).toMatch(/^\|\s*APPROVED \(2026-12-16, by the reviewer, an AI model, at the owner.s request; not the owner.s approval; was DRAFT, PF-86\)/);
    }
  });

  it("say nothing that is not so on a demo with AI off", () => {
    // The demo does not read the box, and it does not describe a business: the sentences say exactly that, and no more.
    expect(UI.landingDemoStep).toMatch(/choose an example/i);
    expect(UI.descriptionNoAi).toMatch(/not read/i);
    expect(UI.draftNoName).toMatch(/Email sign-off/);
  });
});
