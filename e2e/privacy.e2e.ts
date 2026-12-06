import { expect, test } from "@playwright/test";
import { PRIVACY } from "../app/privacy/text";
import { UI } from "../app/wording";
import { accessible, apiRequests, serverAiOn, watch } from "./helpers";

test("every page has a footer link to the privacy page", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  const asked = apiRequests(page);

  for (const path of ["/", "/start", "/results", "/import", "/workspace", "/outreach", "/settings", "/privacy"]) {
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

  // "What is sent?" by a button that sends data leads here too. That button is there when the server has AI on.
  await serverAiOn(page);
  await page.goto("/start", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: UI.whatSent }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: PRIVACY.heading })).toBeVisible();

  expect(asked, "reading the privacy page sends nothing").toEqual([]);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  // The one line that faking the flag causes: the page came as "AI off" and was told "AI on" (React's hydration notice, #418).
  expect(seen.problems.filter((p) => !p.includes("#418")), "console errors and page errors").toEqual([]);
});
