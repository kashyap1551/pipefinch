import { expect, test } from "@playwright/test";
import { PRIVACY } from "../app/privacy/text";
import { UI } from "../app/wording";
import { accessible, apiRequests, watch } from "./helpers";

test("every page has a footer link to the privacy page", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);

  for (const path of ["/", "/start", "/profile", "/import", "/workspace", "/privacy"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.getByRole("contentinfo").getByRole("link", { name: UI.footerPrivacy })).toHaveAttribute("href", "/privacy");
  }

  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("contentinfo").getByRole("link", { name: UI.footerPrivacy }).click();
  await expect(page.getByRole("heading", { level: 1, name: PRIVACY.heading })).toBeVisible();
  for (const { heading, lines } of PRIVACY.sections) {
    await expect(page.getByRole("region", { name: heading }).getByRole("listitem")).toHaveText([...lines]);
  }
  await accessible(page);

  expect(asked, "reading the privacy page sends nothing").toEqual([]);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});
