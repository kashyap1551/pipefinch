import { expect, test, type Page } from "@playwright/test";
import { UI } from "../app/wording";
import { EXAMPLES } from "../lib/demo/examples";
import { bulkBar, closeLead, confirmExample, names, openLead, panel, rowsOf, settled, tick, watch } from "./helpers";

// PF-61 part C: no dead clicks. Every visible, enabled button, link and clickable row a visitor can reach is pressed, and passes only
// if something can be seen to happen where the visitor is looking: the address changes, a panel or a labelled region appears, the
// keyboard moves to a new heading or region, or the words inside the window change. A change below the fold does not count. Two things
// that change no words count as well: the theme button repaints the page, and a button that stays pressed is drawn as pressed.
// Every control also needs a hit area of 40 by 40. Data and AI are off in the test server; every person is invented.
//
// "@sweep": GitHub runs these in a job of their own (.github/workflows/ci.yml).

const CONTROLS = 'button, a[href], summary, [role="tab"], [role="button"], tr.clickable';
const FIT = 39.5;

type Control = { index: number; label: string; skip: string; small: string; excused: string };

/** Tags every control a visitor can press now (inside the open panel, if there is one), and says what is to be skipped. */
function find(page: Page, selector: string) {
  return page.evaluate(
    ({ selector }) => {
      const modal = document.querySelector("dialog[open]");
      const all = [...(modal ?? document).querySelectorAll<HTMLElement>(selector)].filter((el) => {
        const box = el.getBoundingClientRect();
        // A 1px box is a thing only a screen reader meets (a "skip to content" link).
        return box.width > 2 && box.height > 2 && el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !el.matches(':disabled, [aria-disabled="true"]') && !el.closest("[inert], .sr-only");
      });
      return all.map((el, index) => {
        el.dataset.qa = String(index);
        const href = el.getAttribute("href") ?? "";
        const skip =
          el.closest("[data-qa-skip]")?.getAttribute("data-qa-skip") ??
          (href.startsWith("mailto:")
            ? "opens the visitor's email app"
            : el instanceof HTMLAnchorElement && el.origin !== location.origin
              ? "a link to another site"
              : el.matches("a[download]")
                ? "a download"
                : el.matches('[aria-current="page"]')
                  ? "the page you are on, marked as such"
                  : el.matches('[aria-pressed="true"]')
                    ? "already chosen, shown as pressed"
                    : "");
        const label = (el.getAttribute("aria-label") ?? el.innerText ?? "").replace(/\s+/g, " ").trim().slice(0, 60) || el.outerHTML.slice(0, 60);
        return { index, label: el.matches("tr") ? `row: ${label}` : label, skip, small: "", excused: "" };
      });
    },
    { selector },
  );
}

/** Whether a control is 40 by 40 with its middle not covered. "" or the size it has. */
function hitArea(page: Page, index: number) {
  return page.evaluate(
    ({ index, fit }) => {
      const el = document.querySelector<HTMLElement>(`[data-qa="${index}"]`)!;
      el.scrollIntoView({ block: "center", inline: "nearest" });
      const box = el.getBoundingClientRect();
      const own = (hit: Element | null) => Boolean(hit && (el.contains(hit) || hit.closest("label")?.contains(el)));
      const middle = own(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
      if (middle && box.width >= fit && box.height >= fit) return { small: "", excused: "" };
      const size = `${Math.round(box.width)} by ${Math.round(box.height)}`;
      const given = el.getAttribute("data-qa-small");
      if (given) return { small: size, excused: given };
      const words = [...(el.parentElement?.childNodes ?? [])].some((node) => node !== el && node.nodeType === Node.TEXT_NODE && node.textContent!.trim().length > 1);
      if (getComputedStyle(el).display === "inline" && words) return { small: size, excused: "a link inside a sentence" };
      const row = el.closest("tr.clickable");
      if (el.matches("[data-name]") && row && row.getBoundingClientRect().height >= fit) return { small: size, excused: "its whole row does the same and is bigger" };
      return { small: size, excused: "" };
    },
    { index, fit: FIT },
  );
}

/** What a visitor can see now. */
const look = (page: Page) =>
  page.evaluate(() => {
    const inView = (box: DOMRect) => box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
    const shows = (el: Element) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !el.closest(".sr-only");
    const words: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement!;
      const text = node.textContent!.trim();
      if (!text || el.closest("script, style, option") || !shows(el)) continue;
      range.selectNodeContents(node);
      if (inView(range.getBoundingClientRect())) words.push(text);
    }
    for (const field of document.querySelectorAll<HTMLInputElement>("input, textarea, select"))
      if (shows(field) && inView(field.getBoundingClientRect())) words.push(`${field.value}|${field.checked}`);
    const at = document.activeElement;
    return {
      url: location.href,
      theme: document.documentElement.dataset.theme ?? "",
      panels: [...document.querySelectorAll('dialog[open], [role="region"], section[aria-label], section[aria-labelledby]')].filter((el) => shows(el) && inView(el.getBoundingClientRect())).length,
      place: at && at.matches('h1, h2, h3, section, fieldset, dialog, [role="region"], [tabindex="-1"]') ? `${at.tagName} ${at.textContent!.trim().slice(0, 40)}` : "",
      words: words.join("\n"),
      everything: document.body.innerText,
    };
  });

type Look = Awaited<ReturnType<typeof look>>;

const seenToChange = (before: Look, after: Look) =>
  after.url !== before.url || after.theme !== before.theme || after.panels > before.panels || (after.place !== "" && after.place !== before.place) || after.words !== before.words;

/** Presses the tagged control. Returns "" when its result is seen, or what happened instead. */
async function press(page: Page, index: number) {
  const control = page.locator(`[data-qa="${index}"]`);
  await control.scrollIntoViewIfNeeded();
  await settled(page);
  const before = await look(page);
  let download = false;
  const downloaded = () => (download = true);
  page.on("download", downloaded);
  // A button that stays pressed says so by how it is drawn, not by words: read its colours before.
  const paint = () => control.evaluate((el) => ({ pressed: el.getAttribute("aria-pressed"), colours: `${getComputedStyle(el).backgroundColor} ${getComputedStyle(el).borderColor} ${getComputedStyle(el).color}` }));
  const toggle = await control.evaluate((el) => el.hasAttribute("aria-pressed"));
  const unpressed = toggle ? await paint() : null;
  // A clickable row is pressed on its first words, not on the checkbox in it. (On a phone some cells are hidden.)
  if (await control.evaluate((el) => el.matches("tr"))) await control.locator("td:visible").nth(1).click();
  else await control.click();
  if (unpressed) {
    await page.mouse.move(0, 0);
    await settled(page);
    const pressed = await paint();
    if (pressed.pressed !== unpressed.pressed && pressed.colours !== unpressed.colours) return "";
  }
  let after = before;
  for (let wait = 0; wait < 20; wait++) {
    after = await look(page);
    if (download || seenToChange(before, after)) break;
    await page.waitForTimeout(100);
  }
  page.off("download", downloaded);
  if (download || seenToChange(before, after)) return "";
  return after.everything === before.everything ? "nothing" : "only out of view";
}

/** The seed every press starts from: one saved list, with one lead on the outreach board. */
async function seed(page: Page) {
  await page.goto("/start", { waitUntil: "networkidle" });
  await confirmExample(page, "US");
  const first = (await names(rowsOf(page, UI.listName)).first().innerText()).trim();
  await tick(page, first).check();
  await bulkBar(page).getByRole("button", { name: UI.addToOutreach }).click();
  return { first, kept: await page.evaluate(() => JSON.stringify({ ...localStorage })) };
}

type State = { name: string; path: string; arrive?: (page: Page, first: string) => Promise<unknown> };

const drafted = async (page: Page, first: string) => {
  await openLead(page, first);
  await panel(page).getByRole("button", { name: UI.draftEmail }).click();
  await expect(panel(page).getByRole("button", { name: UI.reportDraft })).toBeVisible();
};

const STATES: State[] = [
  { name: "home", path: "/" },
  { name: "plans", path: "/plans" },
  { name: "privacy", path: "/privacy" },
  { name: "Find leads", path: "/start" },
  { name: "Find leads with an example", path: "/start?example=US" },
  { name: "Leads", path: "/results" },
  { name: "Leads with a lead ticked", path: "/results", arrive: (page, first) => tick(page, first).check() },
  { name: "Leads with a lead's panel", path: "/results", arrive: openLead },
  { name: "Leads with a panel and its draft", path: "/results", arrive: drafted },
  { name: "Saved lists", path: "/workspace" },
  { name: "Outreach", path: "/outreach" },
  { name: "Import CSV", path: "/import" },
  { name: "Settings", path: "/settings" },
];

for (const state of STATES) {
  test(`@sweep ${state.name}: every control shows its result, and is big enough to press`, async ({ page, context, baseURL }, info) => {
    test.setTimeout(300_000);
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const seen = watch(page, baseURL!);
    await seen.start();
    const { first, kept } = await seed(page);

    const fresh = async () => {
      await page.evaluate((kept) => {
        localStorage.clear();
        sessionStorage.clear(); // PF-106: the Find leads form is kept there; every press starts from an empty one
        for (const [key, value] of Object.entries(JSON.parse(kept) as Record<string, string>)) localStorage.setItem(key, value);
      }, kept);
      await page.goto(state.path, { waitUntil: "networkidle" });
      await state.arrive?.(page, first);
      await settled(page);
      return find(page, CONTROLS);
    };

    const controls: Control[] = await fresh();
    expect(controls.length, "controls found").toBeGreaterThan(0);
    for (const control of controls) Object.assign(control, await hitArea(page, control.index));

    const dead: string[] = [];
    let pressed = 0;
    for (const control of controls.filter((c) => !c.skip)) {
      const again = await fresh();
      expect(again[control.index]?.label, "the same page again").toBe(control.label);
      const happened = await press(page, control.index);
      pressed++;
      if (happened) dead.push(`${state.name} (${info.project.name}): "${control.label}": ${happened}`);
    }

    const listed = (list: Control[], why: (c: Control) => string) => list.map((c) => `"${c.label}" (${why(c)})`).join(", ") || "none";
    console.log(`SWEEP ${info.project.name} | ${state.name} | found ${controls.length} | pressed ${pressed} | dead ${dead.length}`);
    console.log(`  skipped: ${listed(controls.filter((c) => c.skip), (c) => c.skip)}`);
    console.log(`  small, excused: ${listed(controls.filter((c) => c.small && c.excused), (c) => `${c.small}: ${c.excused}`)}`);
    expect.soft(dead, "dead clicks").toEqual([]);
    expect.soft(controls.filter((c) => c.small && !c.excused).map((c) => `"${c.label}" is ${c.small}`), "hit areas under 40 by 40").toEqual([]);
    expect(seen.outside).toEqual([]);
  });
}

// In the panel of every invented lead the buttons are pressed one after another, each for the first time. A reload before each of
// them would make this several hundred page loads; the states above press the same controls from a fresh page.
for (const example of EXAMPLES) {
  test(`@sweep every panel of ${example.id}: each button shows its result`, async ({ page, context }, info) => {
    test.setTimeout(300_000);
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/start", { waitUntil: "networkidle" });
    await confirmExample(page, example.id);
    await expect(names(rowsOf(page, UI.listName)).first()).toBeVisible();
    const people = (await names(rowsOf(page, UI.listName)).allInnerTexts()).map((text) => text.trim());
    const dead: string[] = [];
    let pressed = 0;
    for (const name of people) {
      await openLead(page, name);
      await settled(page);
      // Links that leave the page are pressed in the states above; the close button comes last, below.
      const controls = (await find(page, "button, summary")).filter((c) => !c.skip && c.label !== UI.closePanel);
      for (const control of controls) {
        if (!(await page.locator(`[data-qa="${control.index}"]`).count())) continue;
        const happened = await press(page, control.index);
        pressed++;
        if (happened) dead.push(`${name} (${info.project.name}): "${control.label}": ${happened}`);
      }
      await closeLead(page);
      pressed++;
    }
    console.log(`SWEEP ${info.project.name} | panels of ${example.id} | leads ${people.length} | pressed ${pressed} | dead ${dead.length}`);
    expect(dead, "dead clicks").toEqual([]);
  });
}
