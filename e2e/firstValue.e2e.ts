import { expect, test } from "@playwright/test";
import { UI } from "../app/wording";
import { names, rowsOf } from "./helpers";

// PF-61 parts D and G: the main path from the home page to the first result, as a first-time visitor takes it. Each press must put
// the next thing to do inside the window, with nothing scrolled by hand. The clicks and the seconds are printed.

test("from the home page to a ranked list of leads: two clicks, each landing in view", async ({ page }, info) => {
  await page.goto("/", { waitUntil: "networkidle" });
  let clicks = 0;
  const started = Date.now();

  await page.getByRole("link", { name: UI.tryDemo }).click();
  clicks++;
  const confirm = page.getByRole("button", { name: UI.confirm });
  await expect(confirm, "the next thing to press is in view").toBeInViewport({ ratio: 1 });

  await confirm.click();
  clicks++;
  const first = names(rowsOf(page, UI.listName)).first();
  await expect(first, "the first lead is in view").toBeInViewport({ ratio: 1 });
  const seconds = (Date.now() - started) / 1000;

  console.log(`FIRST VALUE ${info.project.name}: ${clicks} clicks, ${seconds.toFixed(1)} s`);
  expect(clicks).toBe(2);
});
