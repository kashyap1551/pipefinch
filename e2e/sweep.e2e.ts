import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { UI } from "../app/wording";
import { names, openLead, rowsOf, settled, watch } from "./helpers";

// PF-40 D4: a last sweep of the public demo. Every page, both themes, a computer and a phone. It looks for what a visitor should not see
// (developer text), links that lead nowhere, errors in the console, a keyboard focus that cannot be seen, and contrast (axe). The test
// server has data and AI off, so this is what every visitor without an access code gets. Every person here is invented.

const PAGES = ["/", "/start", "/results", "/workspace", "/outreach", "/import", "/settings", "/privacy", "/plans", "/no-such-page"];
const SIZES = { computer: { width: 1280, height: 800 }, phone: { width: 390, height: 844 } } as const;
const SCHEMES = ["light", "dark"] as const;

/** Text no visitor should read: leftovers of development, an unfilled blank, a technical word of ours. */
const DEVELOPER_TEXT = /\b(TODO|FIXME|lorem ipsum|undefined|NaN)\b|\[object |\{[a-zA-Z]+\}|\bPF-\d+\b|\bDRAFT\b|127\.0\.0\.1|stack trace|\bconsole\.|\.env\b|PIPEFINCH_[A-Z_]+|[A-Z_]{6,}_ENABLED|\bnull\b/;

async function focusProblems(page: Page): Promise<string[]> {
  const problems: string[] = [];
  let stops = 0;
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (let step = 0; step < 80; step++) {
    await page.keyboard.press("Tab");
    const state = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const style = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      const outline = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
      const shadow = style.boxShadow !== "none";
      const label = `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40)}"`;
      return { label, seen: outline || shadow, size: box.width * box.height, first: el.dataset.sweep };
    });
    if (!state) break;
    stops++;
    if (state.size === 0) problems.push(`focus lands on something with no size: ${state.label}`);
    else if (!state.seen) problems.push(`no visible focus: ${state.label}`);
    if (state.first) break; // came round to where it started
    await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (el && !document.querySelector("[data-sweep]")) el.dataset.sweep = "start";
    });
  }
  // A page the keyboard cannot enter at all would pass the loop above for nothing.
  if (stops < 3) problems.push(`the keyboard reached only ${stops} stops`);
  return problems;
}

for (const scheme of SCHEMES) {
  for (const [size, viewport] of Object.entries(SIZES)) {
    test(`the demo, every page: ${size}, ${scheme}`, async ({ page, baseURL, request }, info) => {
      test.skip(info.project.name !== "desktop", "one run sets each size itself");
      test.setTimeout(240_000);
      const seen = watch(page, baseURL!);
      await seen.start();
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme: scheme });
      const found: string[] = [];

      for (const path of PAGES) {
        const response = await page.goto(path, { waitUntil: "networkidle" });
        const missing = path === "/no-such-page";
        if (missing) {
          if (response?.status() !== 404) found.push(`${path}: expected a 404, got ${response?.status()}`);
        } else if (!response?.ok()) found.push(`${path}: status ${response?.status()}`);

        // Developer text.
        const text = await page.locator("body").innerText();
        const leftover = DEVELOPER_TEXT.exec(text);
        if (leftover) found.push(`${path}: developer text "${leftover[0]}" near "${text.slice(Math.max(0, leftover.index - 40), leftover.index + 60).replace(/\s+/g, " ")}"`);

        // Contrast and the other rules of axe, and no sideways scrolling.
        await settled(page);
        const scan = await new AxeBuilder({ page }).analyze();
        for (const violation of scan.violations) found.push(`${path}: axe ${violation.id}: ${violation.help} (${violation.nodes.length})`);
        const width = await page.evaluate(() => document.documentElement.scrollWidth);
        if (width > viewport.width) found.push(`${path}: scrolls sideways (${width} > ${viewport.width})`);

        // Links to our own pages lead somewhere.
        const hrefs = await page.locator("a[href^='/']").evaluateAll((links) => [...new Set(links.map((a) => a.getAttribute("href")!))]);
        for (const href of hrefs) {
          const answer = await request.get(href.split("#")[0] || "/");
          if (!answer.ok()) found.push(`${path}: link ${href} gives ${answer.status()}`);
        }

        // The keyboard: every stop shows where the focus is.
        if (!missing) for (const problem of await focusProblems(page)) found.push(`${path}: ${problem}`);
      }

      // The two overlays: a lead's panel, and on a phone the menu.
      await page.goto("/results", { waitUntil: "networkidle" });
      const open = await openLead(page, (await names(rowsOf(page, UI.listName)).first().innerText()).trim());
      const panelText = await open.innerText();
      const inPanel = DEVELOPER_TEXT.exec(panelText);
      if (inPanel) found.push(`the lead's panel: developer text "${inPanel[0]}"`);
      for (const violation of (await new AxeBuilder({ page }).analyze()).violations) found.push(`the lead's panel: axe ${violation.id}: ${violation.help} (${violation.nodes.length})`);
      for (const problem of await focusProblems(page)) found.push(`the lead's panel: ${problem}`);
      await page.keyboard.press("Escape");
      if (size === "phone") {
        await page.getByRole("button", { name: UI.openMenu }).click();
        for (const violation of (await new AxeBuilder({ page }).analyze()).violations) found.push(`the phone menu: axe ${violation.id}: ${violation.help} (${violation.nodes.length})`);
        for (const problem of await focusProblems(page)) found.push(`the phone menu: ${problem}`);
      }

      expect(found, "what the sweep found").toEqual([]);
      expect(seen.outside, "requests to other hosts").toEqual([]);
      // The page that does not exist is asked for on purpose: the browser notes its 404, and that is all that may be there.
      expect(seen.problems.filter((p) => !p.includes("404 (Not Found)")), "console errors and page errors").toEqual([]);
    });
  }
}
