import { afterEach, describe, expect, it, vi } from "vitest";
import { post } from "@/app/post";
import { UI } from "@/app/wording";

// PF-81, path 6 of the ten (docs/rounds/PF-81-report.md): the one way every screen asks our own server. PF-61's silent-failure hunt
// listed it (SILENT-5): an answer that cannot be read is told as "could not be reached", also when the server was reached and failed.
// That is how it stays, and this holds it.

const CODE = "invented-access-code-long";

afterEach(() => vi.unstubAllGlobals());

function server(respond: () => Promise<Response>) {
  const calls: [string, RequestInit][] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push([url, init]);
    return respond();
  });
  return { calls };
}

describe("asking our own server", () => {
  it("sends the body as JSON, with the access code in its header when one was typed", async () => {
    const fetched = server(async () => Response.json({ ok: true }));
    await post("/api/invented", { description: "Invented." }, `  ${CODE}  `);
    const [url, init] = fetched.calls[0];
    expect(url).toBe("/api/invented");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ description: "Invented." }));
    expect(init.headers).toEqual({ "Content-Type": "application/json", "x-pipefinch-access-code": CODE });
  });

  it("sends no code header when none was typed", async () => {
    const fetched = server(async () => Response.json({ ok: true }));
    await post("/api/invented", {}, "   ");
    expect(fetched.calls[0][1].headers).toEqual({ "Content-Type": "application/json" });
  });

  it("sends a code with other characters encoded, so that the server says 'wrong code' and the browser does not fail", async () => {
    const fetched = server(async () => Response.json({ ok: true }));
    await post("/api/invented", {}, "Kôd-with-umlaut-ü-long-enough");
    expect((fetched.calls[0][1].headers as Record<string, string>)["x-pipefinch-access-code"]).toBe(encodeURIComponent("Kôd-with-umlaut-ü-long-enough"));
  });

  it("hands back what the server said, also when it refused", async () => {
    server(async () => Response.json({ ok: false, error: { kind: "daily_cap", message: "An invented sentence." } }, { status: 429 }));
    expect(await post("/api/invented", {}, "")).toEqual({ ok: false, error: { kind: "daily_cap", message: "An invented sentence." } });
  });

  it("says the server could not be reached when the request fails", async () => {
    server(async () => {
      throw new TypeError("Failed to fetch");
    });
    expect(await post("/api/invented", {}, "")).toEqual({ ok: false, error: { kind: "request", message: UI.requestFailed } });
  });

  it("says the same when the answer is not JSON, such as a host's own error page", async () => {
    server(async () => new Response("<html>Gateway Timeout</html>", { status: 504 }));
    expect(await post("/api/invented", {}, "")).toEqual({ ok: false, error: { kind: "request", message: UI.requestFailed } });
  });
});
