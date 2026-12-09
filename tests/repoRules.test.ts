import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { UI } from "@/app/wording";
import { EXPORT_HEADERS } from "@/lib/csv/export";
import { IMPORT_MESSAGES } from "@/lib/csv/messages";
import { EXAMPLES } from "@/lib/demo/examples";
import { DRAFT_MESSAGES, DRAFT_REASONS } from "@/lib/email/draftMessages";
import { CLAIM_WORDS, ENGLISH_IN_GERMAN } from "@/lib/email/draftWords";
import { TEMPLATES } from "@/lib/email/template";
import { PROFILE_MESSAGES, PROFILE_NOTES } from "@/lib/icp/messages";
import { INDUSTRY_GROUPS } from "@/lib/leads/industryGroups";
import { PROVIDER_MESSAGES } from "@/lib/providers/messages";
import { APP_MESSAGES } from "@/lib/search/messages";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));

const EXAMPLE = /(^|\.)example(\.(com|org|net))?$/;

describe("no real personal data", () => {
  // Images are left out: their bytes are not text, and chance sequences in a (git-ignored) screenshot looked like an address.
  const data = [...files("fixtures"), ...files("lib/demo"), ...files("tests"), ...files("e2e")].filter((file) => !/\.(png|jpe?g|webp)$/i.test(file));

  it("uses only example addresses in fixtures, demo data and tests", () => {
    for (const file of data) {
      for (const [, domain] of readFileSync(file, "utf8").matchAll(/[\p{L}0-9._%+-]+@([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gu)) {
        expect(domain, `${file}: ${domain}`).toMatch(EXAMPLE);
      }
    }
  });

  it("points every fixture and demo profile at an example domain", () => {
    for (const file of [...files("fixtures"), ...files("lib/demo")]) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/(?<![a-z.])linkedin\.com/i);
    }
  });
});

describe("the README", () => {
  const readme = readFileSync("README.md", "utf8");

  // Relative paths, so that GitHub shows them from the repository itself.
  // PF-40 D3: eight pictures (the pages wide and light, the dark theme, a phone light and dark). PF-62: today's in-place results added, so eleven;
  // the lead panel is the first picture, under the demo link, and three are JPEG because a PNG of them is over 300 KB (e2e/readme.e2e.ts).
  it("shows its pictures, which are in the repository, linked by relative paths", () => {
    const pictures = [...readme.matchAll(/!\[[^\]]+\]\(([^)]+)\)/g)].map(([, path]) => path);
    expect(pictures).toEqual(
      [
        "lead-panel.jpg",
        "first-page.jpg",
        "start.png",
        "leads.png",
        "lead-draft.jpg",
        "leads-dark.png",
        "first-page-phone.png",
        "leads-phone.png",
        "leads-phone-dark.png",
        "lead-draft-phone.png",
        "lead-draft-phone-dark.png",
      ].map((name) => `docs/img/${name}`),
    );
    for (const path of pictures) {
      const start = readFileSync(path).subarray(0, 4);
      if (path.endsWith(".png")) expect(start.subarray(1, 4).toString(), path).toBe("PNG");
      else expect([...start.subarray(0, 3)], path).toEqual([0xff, 0xd8, 0xff]);
    }
  });

  it("links the live demo, its privacy page and the case study", () => {
    for (const link of ["https://pipefinch.vercel.app", "https://pipefinch.vercel.app/privacy", "(docs/CASE-STUDY.md)"]) expect(readme, link).toContain(link);
  });
});

describe("the case study", () => {
  const text = readFileSync("docs/CASE-STUDY.md", "utf8");

  // PF-46: markdown links and pictures, and <img src>. Web addresses and anchors are not files.
  it("links only to files in the repository", () => {
    const targets = [...text.matchAll(/\]\(([^)\s]+)\)|<img\b[^>]*\bsrc="([^"]+)"/g)]
      .map((m) => m[1] ?? m[2])
      .filter((target) => !/^([a-z]+:|#)/i.test(target));
    // So that the check cannot pass by finding nothing.
    expect(targets).toEqual(expect.arrayContaining(["rounds/pf-9/results-1280x800-light.png", "rounds/pf-9/results-390x844-light.png", "BUSINESS-CASE.md"]));
    for (const target of targets) {
      const path = join("docs", target.split("#")[0]);
      expect(path, target).not.toMatch(/^(\.\.|private)([\\/]|$)/); // private/ is not on GitHub
      expect(existsSync(path), target).toBe(true);
    }
  });
});

describe("provider modules are pure", () => {
  it("never read the environment or call the network", () => {
    for (const file of files("lib/providers")) {
      const code = readFileSync(file, "utf8");
      expect(code, file).not.toMatch(/process\.env/);
      expect(code, file).not.toMatch(/\bfetch\s*\(/);
    }
  });
});

describe("draft wording", () => {
  const list = readFileSync("docs/WORDING.md", "utf8");

  it("lists every sentence on the page", () => {
    for (const sentence of Object.values(UI)) expect(list, sentence).toContain(sentence);
  });

  it("lists every industry group of the picker", () => {
    for (const { name } of INDUSTRY_GROUPS) expect(list, name).toContain(`| APPROVED (2026-12-04) | ${name} |`);
  });

  it("lists every answer of our own", () => {
    for (const sentence of [...Object.values(APP_MESSAGES), ...Object.values(IMPORT_MESSAGES)]) expect(list, sentence).toContain(sentence);
  });

  it("lists every answer of the profile suggestion, and the names in the example menu", () => {
    for (const sentence of [...Object.values(PROFILE_MESSAGES), ...Object.values(PROFILE_NOTES), ...EXAMPLES.map((e) => e.name)]) expect(list, sentence).toContain(sentence);
  });

  it("lists every answer of the email draft, every reason to reject one, and the words of the template", () => {
    for (const sentence of [...Object.values(DRAFT_MESSAGES), ...Object.values(DRAFT_REASONS)]) expect(list, sentence).toContain(sentence);
    for (const word of Object.values(TEMPLATES).flatMap((t) => Object.values(t))) expect(list, word).toContain(`"${word.trim()}"`);
  });

  it("lists every word of the claims check", () => {
    for (const [word] of CLAIM_WORDS) expect(list, word).toContain(`"${word}`);
  });

  it("lists every word of the check for English in German drafts", () => {
    for (const word of [...ENGLISH_IN_GERMAN.inside, ...ENGLISH_IN_GERMAN.whole]) expect(list, word).toContain(`"${word}"`);
  });

  it("lists every column name of the exported files", () => {
    for (const header of Object.values(EXPORT_HEADERS).flat()) expect(list, header).toContain(`"${header}"`);
  });

  it("lists every provider error message", () => {
    for (const [provider, messages] of Object.entries(PROVIDER_MESSAGES)) {
      for (const sentence of Object.values(messages)) expect(list, `${provider}: ${sentence}`).toContain(sentence);
    }
  });
});
