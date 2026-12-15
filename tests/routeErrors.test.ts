import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PROVIDER_MESSAGES } from "@/lib/providers/messages";
import { draftError } from "@/lib/email/draftMessages";
import { profileError } from "@/lib/icp/messages";
import { researchError } from "@/lib/research/messages";
import { exampleIcp, exampleLead } from "./helpers";

// PF-61 (SILENT-1): when a route fails for a reason of our own, the visitor gets an honest sentence and the server log gets one
// line that says where, and never what was sent: the error's own words could hold a key, a name or a description.

const SECRET = "Quollbrisket invented-secret-000";

const boom = () => {
  throw new TypeError(SECRET);
};

let errors: string[];

beforeEach(() => {
  vi.resetModules();
  errors = [];
  vi.spyOn(console, "error").mockImplementation((...parts) => void errors.push(parts.join(" ")));
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.doUnmock("@/lib/search/service");
  vi.doUnmock("@/lib/email/unlock");
  vi.doUnmock("@/lib/email/draft");
  vi.doUnmock("@/lib/icp/propose");
  vi.doUnmock("@/lib/research/service");
});

const post = (path: string, body: unknown) => new Request(`http://localhost${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const ROUTES = [
  {
    route: "/api/search",
    mock: () => vi.doMock("@/lib/search/service", () => ({ findLeads: boom })),
    load: () => import("@/app/api/search/route"),
    body: () => ({ icp: exampleIcp(), size: 5 }),
    message: PROVIDER_MESSAGES.pdl.unknown,
  },
  {
    route: "/api/email",
    mock: () => vi.doMock("@/lib/email/unlock", () => ({ unlockEmail: boom })),
    load: () => import("@/app/api/email/route"),
    body: () => ({ picked: true, lead: { firstName: "Jane", lastName: "Sample", domain: "example.com" } }),
    message: PROVIDER_MESSAGES.hunter.unknown,
  },
  {
    route: "/api/draft",
    mock: () => vi.doMock("@/lib/email/draft", () => ({ draftEmail: boom, serverDraftDeps: () => ({}) })),
    load: () => import("@/app/api/draft/route"),
    body: () => ({ lead: exampleLead(), icp: exampleIcp(), sellerDescription: "We sell invented things to invented firms.", language: "en" }),
    message: draftError("unknown").message,
  },
  {
    route: "/api/profile",
    mock: () => vi.doMock("@/lib/icp/propose", () => ({ proposeIcp: boom, serverProposeDeps: () => ({}) })),
    load: () => import("@/app/api/profile/route"),
    body: () => ({ description: "We sell invented things to invented firms." }),
    message: profileError("unknown").message,
  },
  // PF-81: the route of company research (PF-73) came after this test and was not in the table.
  {
    route: "/api/research",
    mock: () => vi.doMock("@/lib/research/service", () => ({ researchCompany: boom, serverResearchDeps: () => ({}) })),
    load: () => import("@/app/api/research/route"),
    body: () => ({ lead: exampleLead(), sellerDescription: "We sell invented things to invented firms." }),
    message: researchError("unknown").message,
  },
];

describe.each(ROUTES)("$route when something of ours breaks", ({ route, mock, load, body, message }) => {
  it("tells the visitor, and writes one line that holds nothing of the error's words", async () => {
    mock();
    const { POST } = await load();
    const response = await POST(post(route, body()));

    expect(response.status).toBeGreaterThanOrEqual(500);
    expect(((await response.json()) as { error: { message: string } }).error.message).toBe(message);
    expect(errors).toHaveLength(1);
    const line = JSON.parse(errors[0]) as Record<string, unknown>;
    expect(Object.keys(line)).toEqual(["event", "route", "name", "at"]);
    expect(line).toMatchObject({ event: "route_error", route, name: "TypeError" });
    expect(line.at).toMatch(/^[\w.-]+:\d+$/);
    expect(errors[0]).not.toContain("Quollbrisket");
  });
});

describe("the line", () => {
  it("says nothing of a thing that is not an error, nor of a name that is not a plain word", async () => {
    const { logRouteError } = await import("@/lib/log/routeError");
    logRouteError("/api/search", SECRET);
    logRouteError("/api/search", Object.assign(new Error(SECRET), { name: SECRET }));
    expect(errors.map((e) => JSON.parse(e).name)).toEqual([null, null]);
    expect(errors.join()).not.toContain("Quollbrisket");
  });
});
