import { chromium, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { UI } from "../app/wording";
import { BASE } from "./night-states";

// PF-103 (and PF-108): the six people of the night plan walk through the app, a picture at every step, at 1280 and at 390 wide.
// Invented data only, AI and data off, and any request to another host is blocked and written down.
//   npx tsx scripts/night-walk.ts <picture folder> [p1,p2,...]

const DIR = process.argv[2] ?? "screenshots/pf-103";
const WHO = process.argv[3]?.split(",");

type Profile = { industries: string[]; sizes: string[]; countries: string[]; buyers: { role: string; levels: string[] }[] };

type Walk = {
  page: Page;
  phone: boolean;
  /** A picture of what is in the window now. */
  shot: (name: string) => Promise<void>;
  /** A step that may fail: the walk says so and goes on. */
  step: (name: string, act: () => Promise<unknown>) => Promise<void>;
  nav: (place: string) => Promise<void>;
  scroll: (name: string, times?: number) => Promise<void>;
};

const wait = (page: Page, ms = 700) => page.waitForTimeout(ms);

async function fillProfile(page: Page, p: Profile) {
  for (const industry of p.industries) {
    const box = page.getByRole("combobox", { name: UI.addIndustry, exact: true });
    await box.fill(industry);
    await box.press("Enter");
  }
  for (const size of p.sizes) await page.getByRole("combobox", { name: UI.addSize }).selectOption(size);
  for (const country of p.countries) await page.getByRole("combobox", { name: UI.addCountry }).selectOption(country);
  for (const buyer of p.buyers) {
    await page.getByRole("combobox", { name: UI.addBuyer }).selectOption(buyer.role);
    const group = page.getByRole("group", { name: new RegExp(buyer.role.replace("_", " "), "i") });
    const names: Record<string, RegExp> = { director: /^director/i, manager: /^manager/i, vp: /^(vp|vice)/i, cxo: /c-level/i, owner: /^owner/i };
    for (const level of buyer.levels) {
      const button = group.getByRole("button", { name: names[level] });
      if ((await button.getAttribute("aria-pressed")) !== "true") await button.click();
    }
  }
}

const file = (name: string) => `fixtures/walks/${name}`;

export const PEOPLE: Record<string, (w: Walk) => Promise<void>> = {
  // The founder: no list, no patience.
  p1: async ({ page, shot, step, scroll }) => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await shot("first-page");
    await scroll("first-page-down", 2);
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await step("press Find leads", () => page.getByRole("link", { name: UI.navFind }).filter({ visible: true }).first().click());
    await shot("find-leads");
    await scroll("find-leads-down", 2);
    await step("describe", () => page.getByLabel(UI.descriptionLabel).fill("We are a three-person design agency in Berlin. We make websites and sales material for small software companies in Germany."));
    await shot("described");
    await step("fill it in myself", () => page.getByRole("button", { name: UI.fillMyself }).click());
    await shot("empty-form");
    await step("confirm with nothing chosen", () => page.getByRole("button", { name: UI.confirm }).click());
    await shot("confirm-empty");
    await step("fill the profile", () => fillProfile(page, { industries: ["computer software"], sizes: ["11-50"], countries: ["germany"], buyers: [{ role: "marketing", levels: ["director", "manager"] }] }));
    await shot("filled");
    await step("confirm", async () => {
      await page.getByRole("button", { name: UI.confirm }).click();
      await page.waitForURL("**/results");
    });
    await shot("result");
    await step("show anyway", () => page.getByRole("button", { name: UI.showAnyway }).click({ timeout: 3000 }));
    await shot("result-shown");
    await step("open the first lead", () => page.locator("button[data-name]").first().click());
    await shot("lead");
    await step("draft", () => page.getByRole("dialog").getByRole("button", { name: UI.draftEmail }).click());
    await wait(page, 1500);
    await shot("draft");
  },

  // The packaging man and his German Excel file.
  p2: async ({ page, shot, step, scroll, nav }) => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await shot("first-page");
    await scroll("first-page-down", 2);
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await step("press Find leads", () => page.getByRole("link", { name: UI.navFind }).filter({ visible: true }).first().click());
    await shot("find-leads");
    await step("go to import", () => nav(UI.navImport));
    await shot("import");
    await step("choose the file", () => page.locator("input[type=file]").setInputFiles(file("p2-trade-fair.csv")));
    await wait(page, 1500);
    await shot("after-choosing");
    await scroll("after-choosing-down", 2);
    await step("set up a profile", () => page.getByRole("link", { name: UI.profileLink }).click({ timeout: 3000 }));
    await step("find leads", () => nav(UI.navFind));
    await step("fill it in myself", () => page.getByRole("button", { name: UI.fillMyself }).click());
    await step("fill the profile", () =>
      fillProfile(page, { industries: ["food production", "food & beverages", "cosmetics"], sizes: ["51-200", "201-500"], countries: ["germany", "austria", "switzerland"], buyers: [{ role: "operations", levels: ["director", "manager"] }, { role: "manufacturing", levels: ["director", "manager"] }, { role: "engineering", levels: ["director", "manager"] }] }),
    );
    await shot("profile");
    await step("confirm", async () => {
      await page.getByRole("button", { name: UI.confirm }).click();
      await page.waitForURL("**/results");
    });
    await shot("demo-result");
    await step("back to import", () => nav(UI.navImport));
    await shot("import-again");
    await scroll("import-again-down", 4);
    await step("open the first lead", () => page.locator("button[data-name]").first().click({ timeout: 4000 }));
    await shot("lead");
    await step("close", () => page.getByRole("button", { name: UI.closePanel }).click({ timeout: 3000 }));
    await step("select all and export", () => page.getByRole("checkbox", { name: UI.selectAll }).check({ timeout: 3000 }));
    await shot("selected");
  },

  // The head of sales with 2,000 rows from HubSpot.
  p3: async ({ page, shot, step, scroll, nav }) => {
    await page.goto(BASE + "/import", { waitUntil: "networkidle" });
    await shot("import");
    await step("choose the file", () => page.locator("input[type=file]").setInputFiles(file("p3-hubspot.csv")));
    await wait(page, 2500);
    await shot("after-choosing");
    await scroll("after-choosing-down", 2);
    await step("find leads", () => nav(UI.navFind));
    await step("fill it in myself", () => page.getByRole("button", { name: UI.fillMyself }).click());
    await step("fill the profile", () => fillProfile(page, { industries: ["facilities services", "construction", "utilities"], sizes: ["11-50", "51-200", "201-500"], countries: ["united kingdom", "ireland"], buyers: [{ role: "operations", levels: ["director", "manager", "vp"] }] }));
    await shot("profile");
    await step("confirm", async () => {
      await page.getByRole("button", { name: UI.confirm }).click();
      await page.waitForURL("**/results");
    });
    await step("back to import", () => nav(UI.navImport));
    await wait(page, 2500);
    await shot("import-again");
    await scroll("import-again-down", 3);
    await step("open the first lead", () => page.locator("button[data-name]").first().click({ timeout: 4000 }));
    await shot("lead");
    await step("close", () => page.getByRole("button", { name: UI.closePanel }).click({ timeout: 3000 }));
    await step("export", () => page.getByRole("button", { name: UI.exportTop }).click({ timeout: 3000 }));
    await shot("export");
  },

  // The careful seller.
  p4: async ({ page, shot, step, scroll, nav }) => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await shot("first-page");
    await page.goto(BASE + "/privacy", { waitUntil: "networkidle" });
    await shot("privacy");
    await scroll("privacy-down", 4);
    await page.goto(BASE + "/import", { waitUntil: "networkidle" });
    await shot("import");
    await step("choose the file", () => page.locator("input[type=file]").setInputFiles(file("p4-germany.csv")));
    await wait(page, 1500);
    await shot("after-choosing");
    await step("find leads", () => nav(UI.navFind));
    await step("fill it in myself", () => page.getByRole("button", { name: UI.fillMyself }).click());
    await step("fill the profile", () => fillProfile(page, { industries: ["hospital & health care", "logistics and supply chain"], sizes: ["51-200", "201-500", "501-1000"], countries: ["germany"], buyers: [{ role: "human_resources", levels: ["director", "manager"] }] }));
    await step("confirm", async () => {
      await page.getByRole("button", { name: UI.confirm }).click();
      await page.waitForURL("**/results");
    });
    await step("back to import", () => nav(UI.navImport));
    await shot("ranked");
    await scroll("ranked-down", 2);
    await step("open the first lead", () => page.locator("button[data-name]").first().click({ timeout: 4000 }));
    await shot("lead");
    await step("draft", () => page.getByRole("dialog").getByRole("button", { name: UI.draftEmail }).click({ timeout: 4000 }));
    await wait(page, 1500);
    await shot("draft");
    await step("see under the draft", () => page.getByText(UI.consentNote).scrollIntoViewIfNeeded({ timeout: 3000 }));
    await shot("may-i-write");
  },

  // The sceptic.
  p5: async ({ page, shot, step, scroll }) => {
    await page.goto(BASE + "/start?example=US", { waitUntil: "networkidle" });
    await shot("start");
    await step("confirm", async () => {
      await page.getByRole("button", { name: UI.confirm }).click();
      await page.waitForURL("**/results");
    });
    await shot("leads");
    await step("how fit is decided", () => page.getByText(UI.ruleHeading).click());
    await shot("rule");
    await scroll("leads-down", 1);
    await step("open a Strong lead", () => page.locator("tbody tr").filter({ hasText: UI.bandHigh }).first().locator("button[data-name]").click());
    await shot("strong");
    await step("the reasons one by one", () => page.getByRole("dialog").getByText(UI.whyReasonsFold).click({ timeout: 3000 }));
    await shot("strong-reasons");
    await step("show the record", () => page.getByRole("dialog").getByText(UI.showRecord).first().click({ timeout: 3000 }));
    await shot("strong-record");
    await step("research", () => page.getByRole("dialog").getByRole("button", { name: /research/i }).first().click({ timeout: 3000 }));
    await wait(page, 1200);
    await shot("strong-research");
    await step("close", () => page.getByRole("button", { name: UI.closePanel }).click({ timeout: 3000 }));
    await step("open a Medium lead", () => page.locator("tbody tr").filter({ hasText: UI.bandMedium }).first().locator("button[data-name]").click());
    await shot("medium");
    await step("the reasons one by one", () => page.getByRole("dialog").getByText(UI.whyReasonsFold).click({ timeout: 3000 }));
    await shot("medium-reasons");
  },

  // The recruiter.
  p6: async ({ page, shot, step, scroll, nav }) => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await shot("first-page");
    await scroll("first-page-down", 5);
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await step("try the demo", () => page.getByRole("link", { name: UI.tryDemo }).click());
    await wait(page);
    await shot("demo");
    await step("confirm", async () => {
      await page.getByRole("button", { name: UI.confirm }).click();
      await page.waitForURL("**/results");
    });
    await shot("leads");
    await step("open a lead", () => page.locator("button[data-name]").first().click());
    await shot("lead");
    await step("draft", () => page.getByRole("dialog").getByRole("button", { name: UI.draftEmail }).click());
    await wait(page, 1500);
    await shot("draft");
    await step("close", () => page.getByRole("button", { name: UI.closePanel }).click({ timeout: 3000 }));
    await step("saved lists", () => nav(UI.navSaved));
    await shot("saved");
    await step("plans", async () => {
      await page.goto(BASE + "/plans", { waitUntil: "networkidle" });
    });
    await shot("plans");
  },
};

async function main() {
  const browser = await chromium.launch();
  const notes: string[] = [];
  for (const [who, walk] of Object.entries(PEOPLE)) {
    if (WHO && !WHO.includes(who)) continue;
    for (const [width, height] of [[1280, 800], [390, 844]]) {
      const phone = width < 700;
      const context = await browser.newContext({ viewport: { width, height }, ...(phone ? { hasTouch: true, isMobile: true } : {}), acceptDownloads: true });
      await context.addInitScript("window.__name = (f) => f;");
      await context.route("**/*", (route) => {
        const url = route.request().url();
        if (url.startsWith(BASE) || url.startsWith("blob:") || url.startsWith("data:")) return route.continue();
        notes.push(`${who} ${width}: request to another host: ${url}`);
        return route.abort();
      });
      const page = await context.newPage();
      page.on("console", (m) => {
        if (m.type() === "error" || m.type() === "warning") notes.push(`${who} ${width}: console ${m.type()}: ${m.text().slice(0, 200)}`);
      });
      page.on("pageerror", (e) => notes.push(`${who} ${width}: page error: ${e.message}`));
      page.on("request", (r) => {
        if (r.method() !== "GET") notes.push(`${who} ${width}: sent ${r.method()} ${r.url().replace(BASE, "")}: ${(r.postData() ?? "").slice(0, 120)}`);
      });
      const dir = `${DIR}/${who}-${width}`;
      mkdirSync(dir, { recursive: true });
      let n = 0;
      const shot = async (name: string) => {
        await wait(page, 500);
        await page.screenshot({ path: `${dir}/${String(++n).padStart(2, "0")}-${name}.jpg`, type: "jpeg", quality: 60 });
      };
      const w: Walk = {
        page,
        phone,
        shot,
        step: async (name, act) => {
          try {
            await act();
            await wait(page, 400);
          } catch (e) {
            notes.push(`${who} ${width}: could not "${name}": ${(e as Error).message.split("\n")[0].slice(0, 120)}`);
          }
        },
        nav: async (place) => {
          const menu = page.getByRole("button", { name: UI.openMenu });
          if (await menu.isVisible()) await menu.click();
          await page.getByRole("navigation", { name: UI.navName }).filter({ visible: true }).getByRole("link", { name: place, exact: true }).click({ timeout: 5000 });
          await wait(page);
        },
        scroll: async (name, times = 1) => {
          for (let i = 1; i <= times; i++) {
            const before = await page.evaluate("scrollY");
            await page.mouse.wheel(0, height - 120);
            await wait(page, 500);
            if ((await page.evaluate("scrollY")) === before) return;
            await shot(`${name}-${i}`);
          }
          await page.evaluate("scrollTo(0, 0)");
        },
      };
      await walk(w);
      await context.close();
      console.log(who, width, n, "pictures");
    }
  }
  await browser.close();
  writeFileSync(`${DIR}/notes${WHO ? `-${WHO.join("-")}` : ""}.txt`, notes.join("\n") + "\n");
}
void main();
