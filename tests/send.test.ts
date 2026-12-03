import { describe, expect, it, vi } from "vitest";
import { checkAccess } from "@/lib/access/check";
import { sendProviderRequest } from "@/lib/net/send";

describe("sending a provider request", () => {
  it.each([
    "https://example.com/v5/person/search",
    "http://api.peopledatalabs.com/v5/person/search",
    "https://api.peopledatalabs.com.example.net/v5/person/search",
  ])("refuses %s without calling anything", async (url) => {
    const mock = vi.fn();
    vi.stubGlobal("fetch", mock);
    await expect(sendProviderRequest({ method: "GET", url, headers: {} })).rejects.toThrow("Refused");
    expect(mock).not.toHaveBeenCalled();
  });

  it("sends to a provider, follows no redirect, and gives back status and body", async () => {
    const mock = vi.fn(async () => Response.json({ data: [] }, { status: 429 }));
    vi.stubGlobal("fetch", mock);
    const request = { method: "GET" as const, url: "https://api.hunter.io/v2/email-finder?domain=kestrel.example.com", headers: { "X-API-KEY": "invented" } };
    expect(await sendProviderRequest(request)).toEqual({ status: 429, body: { data: [] } });
    expect(mock).toHaveBeenCalledWith(request.url, expect.objectContaining({ method: "GET", headers: request.headers, redirect: "error", cache: "no-store", signal: expect.any(AbortSignal) }));
  });

  it("gives no body when the answer is not JSON", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>busy</html>", { status: 502 })));
    expect(await sendProviderRequest({ method: "GET", url: "https://api.hunter.io/v2/email-finder", headers: {} })).toEqual({ status: 502, body: null });
  });
});

describe("the owner's access code", () => {
  it("opens only for the exact code", () => {
    expect(checkAccess("invented-access-code-long", "invented-access-code-long")).toBe("granted");
    expect(checkAccess("invented-access-code-long", "invented-access-code-lon")).toBe("wrong");
    expect(checkAccess("invented-access-code-long", "INVENTED-ACCESS-CODE-LONG")).toBe("wrong");
  });

  it("opens for nobody while no code is configured", () => {
    for (const configured of [undefined, "", "   "]) {
      expect(checkAccess(configured, "")).toBe("none");
      expect(checkAccess(configured, "anything")).toBe("none");
    }
  });

  it("treats a missing code as a visitor, not as a wrong guess", () => {
    expect(checkAccess("invented-access-code-long", null)).toBe("none");
    expect(checkAccess("invented-access-code-long", "")).toBe("none");
  });
});
