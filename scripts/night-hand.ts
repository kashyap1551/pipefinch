import { chromium, type Page } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { goto, PAGES, STATES } from "./night-states";

// PF-102: the checks of the night plan that are done "by hand" (WCAG 2.2 AA), done here with a real browser: walking every page with the
// Tab key (is the focus seen, is it under something, is the order the order on screen), text at 200%, and less motion when asked for.
//   npx tsx scripts/night-hand.ts <out.json>

async function walk(page: Page) {
  const problems: string[] = [];
  let previous: { x: number; y: number; name: string } | null = null;
  const seen = new Set<string>();
  for (let i = 0; i < 90; i++) {
    await page.keyboard.press("Tab");
    await page.waitForTimeout(60);
    const at = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement | null;
      if (!e || e === document.body) return null;
      const s = getComputedStyle(e);
      const b = e.getBoundingClientRect();
      const name = `${e.tagName.toLowerCase()} "${(e.getAttribute("aria-label") ?? (e as HTMLInputElement).labels?.[0]?.textContent ?? e.textContent ?? "").trim().slice(0, 40)}"`;
      // The ring may be drawn by the element itself or by a wrapper.
      const ring = (x: Element) => {
        const c = getComputedStyle(x);
        return (c.outlineStyle !== "none" && parseFloat(c.outlineWidth) > 0) || c.boxShadow !== "none";
      };
      const visible = ring(e) || (e.parentElement ? ring(e.parentElement) : false) || s.textDecorationLine.includes("underline");
      const x = Math.min(Math.max(b.left + b.width / 2, 1), innerWidth - 1);
      const y = Math.min(Math.max(b.top + Math.min(b.height / 2, 12), 1), innerHeight - 1);
      const top = document.elementFromPoint(x, y);
      const covered = Boolean(top && !e.contains(top) && !top.contains(e) && !(e as HTMLInputElement).labels?.[0]?.contains(top));
      const offscreen = b.bottom <= 0 || b.top >= innerHeight || b.right <= 0 || b.left >= innerWidth;
      return { name, visible, covered, offscreen, x: b.left, y: b.top + scrollY, key: `${name}@${Math.round(b.left)},${Math.round(b.top + scrollY)}`, side: Boolean(e.closest(".app-side, .sticky-foot, header, [role=dialog]")) };
    });
    if (!at) continue;
    if (seen.has(at.key)) break;
    seen.add(at.key);
    if (!at.visible) problems.push(`focus not seen: ${at.name}`);
    if (at.covered) problems.push(`focus under something: ${at.name}`);
    if (at.offscreen) problems.push(`focus off screen: ${at.name}`);
    // Order: going back up the page inside the same column, outside the sidebar and the sticky bars.
    if (previous && !at.side && at.y < previous.y - 40 && Math.abs(at.x - previous.x) < 200) problems.push(`order goes back up: after ${previous.name} comes ${at.name}`);
    previous = at.side ? null : { x: at.x, y: at.y, name: at.name };
  }
  return { steps: seen.size, problems };
}

async function main() {
  const browser = await chromium.launch();
  const keyboard: Record<string, unknown> = {};
  for (const [width, height] of [[1280, 800], [390, 844]]) {
    for (const [name, act] of STATES) {
      const context = await browser.newContext({ viewport: { width, height } });
      await context.addInitScript("window.__name = (f) => f;");
      const page = await context.newPage();
      try {
        await act(page);
        const r = await walk(page);
        if (r.problems.length) keyboard[`${width} ${name}`] = r;
      } catch (e) {
        keyboard[`${width} ${name}`] = `could not reach: ${(e as Error).message.split("\n")[0].slice(0, 100)}`;
      }
      await context.close();
    }
  }
  const bigText: string[] = [];
  for (const [width, height] of [[1280, 800], [390, 844]]) {
    for (const path of PAGES) {
      const context = await browser.newContext({ viewport: { width, height } });
      await context.addInitScript("window.__name = (f) => f;");
      const page = await context.newPage();
      await goto(page, path);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        const over = document.documentElement.scrollWidth - innerWidth;
        const cut = [...document.querySelectorAll<HTMLElement>("main *, header *, footer *")]
          .filter((e) => {
            const s = getComputedStyle(e);
            if (e.closest(".sr-only") || e.classList.contains("sr-only") || s.textOverflow === "ellipsis" || e.closest("[aria-hidden=true]")) return false;
            const hides = s.overflowX === "hidden" || s.overflow === "hidden";
            return hides && e.scrollWidth > e.clientWidth + 2 && (e.textContent ?? "").trim().length > 0;
          })
          .map((e) => `${e.tagName.toLowerCase()}.${e.className.toString().split(" ")[0]}`);
        return { over, cut: [...new Set(cut)] };
      });
      if (r.over > 0 || r.cut.length) bigText.push(`${width} ${path}: sticks out ${r.over}px, cut off: ${r.cut.join(", ") || "none"}`);
      await context.close();
    }
  }
  const motion: string[] = [];
  for (const path of PAGES) {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    await context.addInitScript("window.__name = (f) => f;");
    const page = await context.newPage();
    await goto(page, path);
    const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
    if (moving) motion.push(`${path}: ${moving} animations still run`);
    await context.close();
  }
  await browser.close();
  writeFileSync(process.argv[2] ?? "night-hand.json", JSON.stringify({ keyboard, bigText, motion }, null, 2));
  console.log("written");
}
void main();
