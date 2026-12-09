import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FlagsProvider } from "@/app/flags";
import { ProfileBuilder } from "@/app/profile/ProfileBuilder";
import { SessionProvider } from "@/app/session";
import { UI } from "@/app/wording";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => undefined, replace: () => undefined }) }));

// PF-68: on Find leads the question comes first, and the note about what sending the text means stands under the box, not above the
// question. Groq is named once, with what it is.

// createElement's own typing cannot say "children after the props" for a component that requires them, so it is called through a plain one.
const h = createElement as unknown as (type: unknown, props: object | null, ...children: unknown[]) => ReactElement;
const page = (aiOn: boolean) => renderToStaticMarkup(h(FlagsProvider, { aiOn }, h(SessionProvider, null, h(ProfileBuilder, {}))));
const text = (markup: string) => markup.replaceAll("&#x27;", "'");

describe("Find leads, with AI on", () => {
  const html = text(page(true));
  const at = (part: string) => html.indexOf(part);

  it("asks the question before it says what sending means", () => {
    expect(at(UI.descriptionLabel)).toBeGreaterThan(-1);
    expect(at(UI.sendNotice)).toBeGreaterThan(at(UI.descriptionLabel));
  });

  it("puts the note under the box, before the industries and the buttons", () => {
    expect(at(UI.sendNotice)).toBeGreaterThan(at("<textarea"));
    expect(at(UI.sendNotice)).toBeLessThan(at(UI.knownIndustries));
    expect(at(UI.sendNotice)).toBeLessThan(at(UI.suggest));
  });

  it("names Groq once, with what it is", () => {
    expect(UI.sendNotice.match(/Groq/g)).toHaveLength(1);
    expect(UI.sendNotice).toContain("Groq (the AI service Pipefinch uses)");
  });
});

describe("Find leads, with AI off", () => {
  it("shows no note about sending text", () => {
    expect(text(page(false))).not.toContain(UI.sendNotice);
  });
});
