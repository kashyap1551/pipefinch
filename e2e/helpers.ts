import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import { UI } from "../app/wording";
import type { ExampleId } from "../lib/demo/examples";

// The frame of the app: on a phone the sidebar is behind the menu button.

export const sidebar = (page: Page) => page.getByRole("navigation", { name: UI.navName });

/** The title of the box for the access code. The box's own label says the same words, so only the title is meant. */
export const ownerSummary = (page: Page) => page.locator("summary").getByText(UI.ownerHeading, { exact: true });

/** Goes to a screen by the sidebar, so that the page's memory stays. */
export async function goTo(page: Page, place: string) {
  const menu = page.getByRole("button", { name: UI.openMenu });
  if (await menu.isVisible()) await menu.click();
  await sidebar(page).getByRole("link", { name: place, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: place, exact: true })).toBeVisible();
}

/** On "Find leads": takes an example, confirms it and arrives at the leads. */
export async function confirmExample(page: Page, id: ExampleId) {
  await page.getByLabel(UI.exampleLabel).selectOption(id);
  await page.getByRole("button", { name: UI.confirm }).click();
  await page.waitForURL("**/results");
}

/**
 * The test server has AI switched off, so "Find leads" hides "Suggest my customer profile". A test of the AI path needs the page as a server
 * with AI on would make it: this turns the one flag in the page's own data on, for the pages loaded after this call. Nothing else changes.
 */
export async function serverAiOn(page: Page) {
  await page.route("**/start", async (route) => {
    if (route.request().resourceType() !== "document") return route.fallback();
    const response = await route.fetch();
    const body = (await response.text()).replace(/aiOn(\\*)":false/g, 'aiOn$1":true');
    await route.fulfill({ response, body });
  });
}

/** On "Find leads" the optional fields stand behind "More" (PF-106). This opens it, if it is closed. */
export async function openMore(page: Page) {
  const summary = page.locator("summary", { hasText: UI.moreSummary });
  if (!(await summary.evaluate((el) => (el.parentElement as HTMLDetailsElement).open))) await summary.click();
}

// The leads table and the panel of one lead.

export const rowsOf = (page: Page, table: string) => page.getByRole("table", { name: table }).locator("tbody > tr");
export const names = (rows: Locator) => rows.locator("button[data-name]");
export const panel = (page: Page) => page.getByRole("dialog", { name: UI.panelName });
export const tick = (page: Page, name: string) => page.getByRole("checkbox", { name: `${UI.pick} ${name}`, exact: true });
export const bulkBar = (page: Page) => page.getByRole("region", { name: UI.bulkName });

export async function openLead(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).click();
  await expect(panel(page).getByRole("heading", { level: 2, name })).toBeVisible();
  return panel(page);
}

export async function closeLead(page: Page) {
  await panel(page).getByRole("button", { name: UI.closePanel }).click();
  await expect(panel(page)).toHaveCount(0);
}

/** Collects what must stay empty: requests to other hosts, and console and page errors. */
export function watch(page: Page, baseURL: string) {
  const outside: string[] = [];
  const problems: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console: ${m.text()}`);
  });
  page.on("pageerror", (e) => problems.push(`page: ${e.message}`));
  return {
    outside,
    problems,
    start: () =>
      page.route("**/*", (route) => {
        const url = route.request().url();
        // A download is made by the page itself, in the browser.
        if (url.startsWith(baseURL) || url.startsWith("blob:")) return route.continue();
        outside.push(url);
        return route.abort();
      }),
  };
}

/**
 * Waits until what fades in or glides has arrived (PF-54): halfway, its words would count as faint and its box would still be moving.
 * What repeats for ever is not waited for.
 */
export const settled = (page: Page) =>
  page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect!.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));

export async function accessible(page: Page) {
  await settled(page);
  const scan = await new AxeBuilder({ page }).analyze();
  expect(scan.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  // The page never scrolls sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
}

/** The paths of our own API the page asks for, in order. */
export function apiRequests(page: Page) {
  const asked: { path: string; body: string; headers: Record<string, string> }[] = [];
  page.on("request", (r) => {
    const { pathname } = new URL(r.url());
    if (pathname.startsWith("/api/")) asked.push({ path: pathname, body: r.postData() ?? "", headers: r.headers() });
  });
  return asked;
}

// The keyboard (PF-56).

/** The focused thing, in words, for a message. "body" means that no thing has the keyboard. */
export const focused = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return "body";
    const said = el.getAttribute("aria-label") || el.innerText || (el as HTMLInputElement).labels?.[0]?.innerText || el.id;
    return `${el.tagName.toLowerCase()} "${(said ?? "").trim().replace(/\s+/g, " ").slice(0, 50)}"`;
  });

/**
 * How well the focus ring shows. The window round the focused thing is pictured with its outline and without; the pixels that
 * differ are the ring, and in the second picture they are what is next to it. The answer is how many of them reach 3 to 1,
 * counted in lines round the thing: 1 is one full pixel line all round, a 2px ring is about 2. A ring that is covered, cut off
 * or faint comes out near 0.
 */
export async function ringLines(page: Page) {
  // A link that wraps over two lines has two boxes, each with its own ring.
  const { at, boxes } = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const sides = ({ left, top, right, bottom }: DOMRect) => ({ left, top, right, bottom });
    return { at: sides(el.getBoundingClientRect()), boxes: [...el.getClientRects()].map(sides) };
  });
  const view = page.viewportSize()!;
  const x = Math.max(0, Math.floor(at.left) - 6);
  const y = Math.max(0, Math.floor(at.top) - 6);
  const clip = { x, y, width: Math.min(view.width, Math.ceil(at.right) + 6) - x, height: Math.min(view.height, Math.ceil(at.bottom) + 6) - y };
  if (clip.width <= 0 || clip.height <= 0) return 0;
  const shot = () => page.screenshot({ clip, animations: "disabled", caret: "hide", scale: "css" });
  const outline = (colour: string) =>
    page.evaluate((value) => {
      const style = (document.activeElement as HTMLElement).style;
      if (value) style.setProperty("outline-color", value, "important");
      else style.removeProperty("outline-color");
    }, colour);
  const ringed = await shot();
  await outline("transparent");
  const bare = await shot();
  await outline("");
  const strong = await page.evaluate(
    async ([a, b]) => {
      const pixels = async (png: string) => {
        const img = new Image();
        img.src = `data:image/png;base64,${png}`;
        await img.decode();
        const canvas = document.createElement("canvas");
        [canvas.width, canvas.height] = [img.width, img.height];
        const ink = canvas.getContext("2d")!;
        ink.drawImage(img, 0, 0);
        return ink.getImageData(0, 0, img.width, img.height).data;
      };
      const [one, two] = [await pixels(a), await pixels(b)];
      const part = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
      const light = (d: Uint8ClampedArray, i: number) => 0.2126 * part(d[i]) + 0.7152 * part(d[i + 1]) + 0.0722 * part(d[i + 2]);
      let count = 0;
      for (let i = 0; i < one.length; i += 4) {
        const [hi, lo] = [light(one, i), light(two, i)].sort((m, n) => n - m);
        if ((hi + 0.05) / (lo + 0.05) >= 3) count++;
      }
      return count;
    },
    [ringed.toString("base64"), bare.toString("base64")],
  );
  // Once round each box, as far as it is inside the window.
  const round = boxes.reduce((sum, b) => sum + 2 * (Math.max(1, Math.min(view.width, b.right) - Math.max(0, b.left)) + Math.max(1, Math.min(view.height, b.bottom) - Math.max(0, b.top))), 0);
  return strong / round;
}

/** The focused thing shows a ring that can be seen. */
export async function expectRing(page: Page) {
  const what = await focused(page);
  expect(what, "something has the keyboard").not.toBe("body");
  expect(await ringLines(page), `a visible focus ring on ${what} (${new URL(page.url()).pathname})`).toBeGreaterThanOrEqual(1);
}
