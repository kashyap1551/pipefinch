import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement, type ComponentType, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UI } from "@/app/wording";
import { register } from "@/instrumentation";
import { checkAccess } from "@/lib/access/check";
import { ACCESS_HEADER } from "@/lib/access/header";
import { accessCodeProblem } from "@/lib/access/codeRule";
import { readSwitches } from "@/lib/config/switches";
import { ALL_EXAMPLE_LEADS } from "@/lib/demo/exampleLeads";
import { PROFILE_MESSAGES } from "@/lib/icp/messages";
import { DEFAULT_CAPS, readCaps } from "@/lib/limits/caps";
import { APP_MESSAGES } from "@/lib/search/messages";
import { CLEARED_VARIABLES } from "./setup/cleanEnv";
import { exampleIcp, exampleLead } from "./helpers";

// A host with NO environment variables at all must run the public demo (docs/LAUNCH-CHECKLIST.md). The test runner clears every
// variable Pipefinch reads (tests/setup/cleanEnv.ts), and its network guard fails any test here that tries to call out.

const EMPTY: Record<string, string | undefined> = {};

/** Things a visitor of the public demo could try, to get more than the demo. */
const TRIES: [string, Record<string, string>][] = [
  ["nothing", {}],
  ["an access code", { [ACCESS_HEADER]: "invented-access-code-long-000" }],
  ["their own keys", { "x-pipefinch-pdl-key": "invented-own-key", "x-pipefinch-hunter-key": "invented-own-key" }],
];

type Route = (request: Request) => Promise<Response>;

const ask = (route: Route, body: unknown, headers: Record<string, string>) =>
  route(new Request("http://localhost/api", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) }));

describe("settings built from an empty environment", () => {
  it("has every switch off", () => {
    expect(readSwitches(EMPTY)).toEqual({ dataEnabled: false, aiEnabled: false, ownKeysEnabled: false });
  });

  it("opens owner mode for no code at all, because none is set", () => {
    for (const sent of [null, "", "x", "invented-access-code-long-000", "undefined"]) {
      expect(checkAccess(EMPTY.PIPEFINCH_ACCESS_CODE, sent), String(sent)).toBe("none");
    }
  });

  it("lets the server start", () => {
    expect(accessCodeProblem(EMPTY.PIPEFINCH_ACCESS_CODE)).toBeNull();
    for (const name of CLEARED_VARIABLES) expect(process.env[name]).toBeUndefined();
    expect(() => register()).not.toThrow();
  });

  it("needs no cap to be set", () => {
    expect(readCaps(EMPTY)).toEqual(DEFAULT_CAPS);
  });
});

describe.each(TRIES)("the routes with no environment variables, sent %s", (_, headers) => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("search answers with invented leads", async () => {
    const { POST } = await import("@/app/api/search/route");
    const response = await ask(POST, { icp: exampleIcp(), size: 10 }, headers);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.mode).toBe("demo");
    const invented = ALL_EXAMPLE_LEADS.map((l) => l.person.fullName);
    for (const { lead } of body.ranked) expect(invented).toContain(lead.person.fullName);
  });

  it("a profile request says that AI is switched off", async () => {
    const { POST } = await import("@/app/api/profile/route");
    const response = await ask(POST, { description: "We sell lighting to warehouses in Germany and Austria." }, headers);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, error: { kind: "ai_off", message: PROFILE_MESSAGES.ai_off } });
  });

  it("an email draft is the template made by code", async () => {
    const { POST } = await import("@/app/api/draft/route");
    const response = await ask(POST, { lead: exampleLead(), icp: exampleIcp(), sellerDescription: "We sell lighting to warehouses.", language: "en" }, headers);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, source: "template", why: "ai_off" });
  });

  it("an email lookup says that it is switched off", async () => {
    const { POST } = await import("@/app/api/email/route");
    const response = await ask(POST, { picked: true, lead: { firstName: "Jane", lastName: "Sample", domain: "kestrel.example.com" } }, headers);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, error: { kind: "data_off", message: APP_MESSAGES.email_data_off } });
  });
});

describe("pages", () => {
  const files = (folder: string): string[] =>
    readdirSync(folder, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(folder, e.name)) : [join(folder, e.name)]));

  // The one layout looks at the data switch, for its "Demo data" badge. A new file that reads a setting belongs in this test.
  it("read no environment variable, except the layout", () => {
    const pages = files("app").filter((file) => file.endsWith(".tsx"));
    expect(pages.length).toBeGreaterThan(5);
    expect(pages.filter((file) => readFileSync(file, "utf8").includes("process.env"))).toEqual(["app/layout.tsx"]);
  });

  it("show invented leads on the leads page with nothing set", async () => {
    const { default: Leads } = await import("@/app/results/page");
    const { SessionProvider } = await import("@/app/session");
    // What the layout puts around every page.
    const around = SessionProvider as ComponentType<{ children?: ReactNode }>;
    const html = renderToStaticMarkup(createElement(around, null, Leads()));
    expect(html).toContain(ALL_EXAMPLE_LEADS[0].person.fullName);
    expect(html).toContain(UI.notice);
  });
});
