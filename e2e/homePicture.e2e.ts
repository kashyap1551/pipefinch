import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { EXAMPLE_LEADS } from "../lib/demo/exampleLeads";
import { EXAMPLES } from "../lib/demo/examples";
import { UI } from "../app/wording";
import { rowsOf } from "./helpers";

// PF-50: the home page's picture of the Leads page. It is this app with data and AI off, showing the US demo example, whose people
// and companies are all invented (lib/demo/exampleLeads.ts). Light, as in the laptop of the approved mockup (PF-55), at twice the size. A picture
// is taken only when its file is missing; "npm run picture:home" takes both again. The app must be built again before it serves a new file.

const SIZES = [
  { file: "public/home/leads.png", width: 1280, height: 800 },
  { file: "public/home/leads-phone.png", width: 390, height: 720 },
];

test.use({ deviceScaleFactor: 2, colorScheme: "light" });

test("the home page's picture of the Leads page, from the demo data", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one project takes both sizes");
  const again = info.config.updateSnapshots === "all";
  const wanted = SIZES.filter(({ file }) => again || !existsSync(file));
  test.skip(wanted.length === 0, "both pictures are there");

  const example = EXAMPLES[0];
  for (const { file, width, height } of wanted) {
    await page.setViewportSize({ width, height });
    await page.goto(`/start?example=${example.id}`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: UI.confirm }).click();
    await expect(rowsOf(page, UI.listName)).toHaveCount(EXAMPLE_LEADS[example.id].length);
    await page.evaluate(() => document.fonts.ready);
    await page.mouse.move(0, 0);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: file, animations: "disabled" });
  }
});
