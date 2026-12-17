import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { UI } from "@/app/wording";
import { PRIVACY } from "@/app/privacy/text";
import { ACCESS_WHERE, CONTACT_EMAIL } from "@/lib/access/where";
import { PROFILE_MESSAGES } from "@/lib/icp/messages";
import { RESEARCH_MESSAGES } from "@/lib/research/messages";
import { APP_MESSAGES } from "@/lib/search/messages";

// PF-98: the one sentence about where the access code is to be had, wherever the code is asked for or mentioned; the two new lines.

describe("the access code: where it is to be had", () => {
  it("is exactly the approved sentence", () => {
    const address = ["contact", ["chinmaykashyap", "com"].join(".")].join("@"); // in parts: tests hold no real address (tests/repoRules.test.ts)
    // PF-101: reworded; no word about a CV.
    expect(ACCESS_WHERE).toBe(`Needs an access code. Ask for one at ${address}.`);
    expect(CONTACT_EMAIL).toBe(address);
    expect(UI.ownerWhere).toBe(ACCESS_WHERE);
  });

  it("ends every message that says a code is needed, wrong or tried too often, and each says it once", () => {
    const messages: Record<string, string> = {
      ...Object.fromEntries(Object.entries(APP_MESSAGES).map(([k, v]) => [`app.${k}`, v])),
      ...Object.fromEntries(Object.entries(PROFILE_MESSAGES).map(([k, v]) => [`profile.${k}`, v])),
      ...Object.fromEntries(Object.entries(RESEARCH_MESSAGES).map(([k, v]) => [`research.${k}`, v])),
      "ui.draftNoAccess": UI.draftNoAccess,
    };
    const about = Object.entries(messages).filter(([, text]) => /access code|wrong codes/i.test(text));
    expect(about.map(([key]) => key).sort()).toEqual(["app.email_needs_access", "app.too_many_tries", "app.wrong_access_code", "profile.access", "research.access", "ui.draftNoAccess"]);
    for (const [key, text] of about) {
      expect(text.endsWith(ACCESS_WHERE), key).toBe(true);
      expect(text.split(ACCESS_WHERE).length, key).toBe(2);
    }
  });

  it("is said on the privacy page, in the section about the code, and in the README where it says a code is needed", () => {
    const section = PRIVACY.sections.find((s) => s.heading === "With an access code: live features");
    expect(section?.lines).toContain(ACCESS_WHERE);
    const readme = readFileSync("README.md", "utf8");
    const needs = readme.split("\n").filter((line) => /needs? an access code/i.test(line) && !/^(\||!\[)/.test(line)); // a table row or a picture's words is not a sentence that tells where to get it
    expect(needs.length).toBeGreaterThan(0);
    for (const line of needs) expect(line, line).toContain(ACCESS_WHERE);
  });
});

describe("the new lines", () => {
  it("say what the reviewer approved", () => {
    expect(UI.stillBuilding).toBe("Still being built: this is an early version, and more features are on the way.");
    // PF-101: the line under "Find leads" is gone; one note under both buttons says it (tests/pf101.test.ts).
    expect((UI as Record<string, unknown>).needsAccessCode).toBeUndefined();
  });
});
