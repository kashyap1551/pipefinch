import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import nextConfig, { SECURITY_HEADERS } from "@/next.config";
import { readBody, serverContext, accessRefusal } from "@/lib/api/http";
import { limitedText, MAX_BODY_BYTES, MAX_REQUESTS_PER_MINUTE, newRateLimiter } from "@/lib/api/limits";

// PF-106: the security basics, each with a test (the night plan's bar). Everything here is invented.

const post = (body: string, headers: Record<string, string> = {}) => new Request("http://localhost/api/search", { method: "POST", body, headers });
const anything = { safeParse: (value: unknown) => (value === undefined ? { success: false as const } : { success: true as const, data: value }) };

describe("the headers of every answer (issue 63)", () => {
  const value = (key: string) => SECURITY_HEADERS.find((h) => h.key === key)?.value ?? "";

  it("are on every path", async () => {
    expect(await nextConfig.headers!()).toEqual([{ source: "/(.*)", headers: SECURITY_HEADERS }]);
  });

  it("forbid framing and sniffing, keep addresses short, and hold the content to this site", () => {
    expect(value("X-Frame-Options")).toBe("DENY");
    expect(value("X-Content-Type-Options")).toBe("nosniff");
    expect(value("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    const policy = value("Content-Security-Policy");
    for (const part of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"]) expect(policy).toContain(part);
    expect(policy).not.toContain("unsafe-eval");
    expect(policy).not.toContain("http://*");
  });
});

describe("a limit on the size of a request (issue 64)", () => {
  it("reads a request of the usual size", async () => {
    expect(await readBody(post('{"a":1}'), anything)).toEqual({ a: 1 });
  });

  it("stops at one that is too large, whether or not it says its size", async () => {
    const big = JSON.stringify({ a: "x".repeat(MAX_BODY_BYTES) });
    expect(await readBody(post(big), anything)).toBeNull();
    expect(await limitedText(post(big, { "content-length": "5" }))).toBeNull();
    expect(await limitedText(post("{}", { "content-length": String(MAX_BODY_BYTES + 1) }))).toBeNull();
  });
});

describe("a limit on the number of requests (issue 64)", () => {
  it("refuses a client after too many in a minute, and lets it in again after that minute", () => {
    const limiter = newRateLimiter(3, 5);
    const at = (s: number) => new Date(Date.UTC(2026, 11, 28, 10, 0, s));
    expect([1, 2, 3].map((s) => limiter.over("203.0.113.7", at(s)))).toEqual([false, false, false]);
    expect(limiter.over("203.0.113.7", at(4))).toBe(true);
    expect(limiter.over("203.0.113.8", at(4))).toBe(false);
    expect(limiter.over("203.0.113.7", at(61))).toBe(false);
  });

  it("is applied by the routes, with a sentence that says what to do", async () => {
    const from = () => post("{}", { "x-forwarded-for": "198.51.100.23" });
    for (let i = 0; i < MAX_REQUESTS_PER_MINUTE; i++) expect(serverContext(from()).access).not.toBe("busy");
    const refused = accessRefusal(serverContext(from()).access)!;
    expect(refused.status).toBe(429);
    expect((await refused.json()).error.message).toMatch(/Wait a minute/);
  });
});

describe("text from strangers is never shown as HTML", () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? files(join(dir, name)) : [join(dir, name)]));

  it("the one place that writes raw HTML is the theme script of our own", () => {
    const raw = [...files("app"), ...files("lib")].filter((file) => /\.tsx?$/.test(file) && /dangerouslySetInnerHTML|\.innerHTML|insertAdjacentHTML|document\.write/.test(readFileSync(file, "utf8")));
    expect(raw).toEqual(["app/layout.tsx"]);
    expect(readFileSync("app/layout.tsx", "utf8")).toContain("dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}");
  });
});
