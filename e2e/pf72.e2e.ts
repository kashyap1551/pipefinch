import { expect, test } from "@playwright/test";
import { UI } from "../app/wording";

// PF-72: on the live site "Open the demo", on the home page's picture, was white words on a white label: the navy scope's colour for
// words won over the label's own. The link was there and worked, so no test of words or clicks saw it. The white labels of the home
// page must be readable, whatever the visitor's setting.

for (const scheme of ["light", "dark"] as const) {
  test(`the home page's white labels can be read, "${UI.openDemo}" among them (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByRole("link", { name: UI.openDemo })).toBeVisible();
    // The contrast of each shown label's words on its own ground (WCAG 2: at least 4.5 to 1).
    const labels = await page.locator("a.home-white:visible").evaluateAll((links) =>
      links.map((link) => {
        const light = (colour: string) => {
          const [r, g, b] = colour.match(/[\d.]+/g)!.map((v) => {
            const part = Number(v) / 255;
            return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const style = getComputedStyle(link);
        const [high, low] = [light(style.color), light(style.backgroundColor)].sort((a, b) => b - a);
        return { words: link.textContent!.trim(), contrast: (high + 0.05) / (low + 0.05) };
      }),
    );
    expect(labels.map((l) => l.words)).toContain(UI.openDemo);
    expect(labels.filter((l) => l.contrast < 4.5).map((l) => `"${l.words}" is ${l.contrast.toFixed(1)} to 1`)).toEqual([]);
  });
}
