import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { buildPayload, checkWebhookUrl, forgetWebhook, readWebhook, saveWebhook, sendToWebhook, WEBHOOK_KEY } from "@/lib/crm/webhook";
import { rankLeads, type RankedLead } from "@/lib/ranking/rank";
import { DEMO_ICP } from "@/lib/demo/icp";
import { DEMO_LEADS } from "@/lib/demo/leads";
import { deleteEverything, PREFIX, type KeyStore } from "@/lib/workspace/store";

// Sending picked leads to the user's own webhook. Every fetch here is a mock; every person and address is invented.

const HOOK = "https://hooks.example.com/webhook/invented-path";

const jane: RankedLead = {
  fit: "high",
  metCount: 1,
  lead: {
    source: "csv",
    person: { fullName: "Jane Sample", firstName: "Jane", lastName: "Sample", jobTitle: "Head of Operations", role: "operations", levels: ["director"], linkedinUrl: "https://linkedin.example.com/in/jane-sample" },
    company: { name: "Beispiel Logistik", domain: "beispiel.example.com", sizeRange: "201-500", industry: "warehousing", hqCountry: "germany" },
    email: { address: "jane.sample@example.com", status: "verified", source: "csv" },
  },
  reasons: [{ criterion: "industry", outcome: "met", fieldPath: "company.industry", value: "warehousing" }],
};

const bare: RankedLead = {
  fit: "low",
  metCount: 0,
  lead: {
    source: "csv",
    person: { fullName: "Noname", firstName: null, lastName: null, jobTitle: null, role: null, levels: [] },
    company: { name: "Leer Beispiel", domain: null, sizeRange: null, industry: null, hqCountry: null },
  },
  reasons: [],
};

const draft = { subject: "A question", body: "Hello Jane Sample,\n\nKind regards", factsUsed: [] };

describe("the webhook address", () => {
  it("is accepted only with https, and says its host", () => {
    expect(checkWebhookUrl(`  ${HOOK}?token=invented  `)).toEqual({ ok: true, url: `${HOOK}?token=invented`, host: "hooks.example.com" });
    expect(checkWebhookUrl("HTTPS://Hooks.Example.com:8443/x")).toMatchObject({ ok: true, host: "hooks.example.com:8443" });
  });

  it.each([
    ["", "invalid"],
    ["hooks.example.com/x", "invalid"],
    ["/relative", "invalid"],
    ["https://", "invalid"],
    ["http://hooks.example.com/x", "not_https"],
    ["ftp://hooks.example.com/x", "not_https"],
    ["javascript:alert(1)", "not_https"],
    ["data:text/plain,hello", "not_https"],
    ["https://someone:secret@hooks.example.com/x", "credentials"],
    [`https://hooks.example.com/${"x".repeat(2000)}`, "invalid"],
  ])("refuses %s", (text, reason) => {
    expect(checkWebhookUrl(text)).toEqual({ ok: false, reason });
  });
});

// For trying a webhook on one's own computer (n8n, docs/CRM-WEBHOOK.md): http, only to this computer, only from a page of this computer.
describe("an http address on one's own computer", () => {
  const LOCAL = ["http://localhost:5678/webhook-test/invented", "http://127.0.0.1:5678/webhook-test/invented"];
  const OWN_PAGES = ["localhost", "127.0.0.1"];
  const OTHER_PAGES = ["pipefinch.example.com", "pipefinch.vercel.app", "localhost.example.com", "127.0.0.1.example.com", "192.168.1.20", ""];
  const refused = { ok: false, reason: "not_https" };

  it.each(LOCAL)("is accepted on a page that runs on this computer: %s", (address) => {
    for (const page of OWN_PAGES) expect(checkWebhookUrl(address, page), page).toEqual({ ok: true, url: address, host: new URL(address).host });
  });

  it.each(LOCAL)("is refused on any other page, such as the live site: %s", (address) => {
    for (const page of OTHER_PAGES) expect(checkWebhookUrl(address, page), page).toEqual(refused);
  });

  it("is refused where there is no page at all", () => {
    expect(checkWebhookUrl(LOCAL[0])).toEqual(refused);
  });

  it.each(["http://example.com/x", "http://hooks.example.com:5678/x", "http://localhost.example.com/x", "http://127.0.0.1.example.com/x", "http://192.168.1.20:5678/x", "http://0.0.0.0:5678/x", "ftp://localhost/x", "ws://localhost:5678/x"])(
    "does not open the door to %s on any page",
    (address) => {
      for (const page of [...OWN_PAGES, "pipefinch.example.com", ""]) expect(checkWebhookUrl(address, page), page).toEqual(refused);
    },
  );

  it("is not fooled by a user name that looks like this computer", () => {
    expect(checkWebhookUrl("http://localhost@example.com/x", "localhost")).toEqual(refused);
    expect(checkWebhookUrl("http://someone:secret@localhost:5678/x", "localhost")).toEqual({ ok: false, reason: "credentials" });
  });

  it("is kept and sent to on a local page, and neither elsewhere", async () => {
    const kept = new Map<string, string>();
    const store: KeyStore = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => void kept.set(key, value), removeItem: (key) => void kept.delete(key), key: () => null, length: 0 };
    const fetch = vi.fn(async () => new Response("ok"));
    vi.stubGlobal("fetch", fetch);

    vi.stubGlobal("location", { hostname: "localhost" });
    expect(saveWebhook(store, LOCAL[0])).toBe(true);
    expect(readWebhook(store)).toBe(LOCAL[0]);
    expect(await sendToWebhook(LOCAL[0], buildPayload([{ item: jane }]))).toEqual({ ok: true });
    expect(fetch).toHaveBeenCalledTimes(1);

    vi.stubGlobal("location", { hostname: "pipefinch.example.com" });
    expect(readWebhook(store)).toBeNull();
    expect(saveWebhook(store, LOCAL[1])).toBe(false);
    expect(await sendToWebhook(LOCAL[0], buildPayload([{ item: jane }]))).toEqual({ ok: false, status: null });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("what is sent", () => {
  it("has one shape: names, title, company, domain, country, LinkedIn, reasons, the draft, and the source", () => {
    expect(buildPayload([{ item: jane, draft }, { item: bare }])).toEqual({
      source: "pipefinch",
      leads: [
        {
          fullName: "Jane Sample",
          firstName: "Jane",
          lastName: "Sample",
          jobTitle: "Head of Operations",
          company: "Beispiel Logistik",
          companyDomain: "beispiel.example.com",
          companyCountry: "Germany",
          linkedinUrl: "https://linkedin.example.com/in/jane-sample",
          reasons: ["company.industry: met (warehousing)"],
          draftSubject: "A question",
          draftBody: "Hello Jane Sample,\n\nKind regards",
        },
        {
          fullName: "Noname",
          firstName: null,
          lastName: null,
          jobTitle: null,
          company: "Leer Beispiel",
          companyDomain: null,
          companyCountry: null,
          linkedinUrl: null,
          reasons: [],
          draftSubject: null,
          draftBody: null,
        },
      ],
    });
  });

  it("never holds an email address of the record, or a field it does not list", () => {
    const secret = "invented-secret-value-000000000000";
    const item = { ...jane, accessCode: secret, lead: { ...jane.lead, apiKey: secret } } as unknown as RankedLead;
    const text = JSON.stringify(buildPayload([{ item, draft: { ...draft, accessCode: secret } as typeof draft }]));
    expect(text).not.toContain("jane.sample@example.com");
    expect(text).not.toContain(secret);
  });

  it("is the shape docs/CRM-WEBHOOK.md shows", () => {
    const doc = readFileSync("docs/CRM-WEBHOOK.md", "utf8");
    const example = JSON.parse(/```json\n([\s\S]*?)\n```/.exec(doc)![1]) as { source: string; leads: object[] };
    const real = buildPayload(rankLeads(DEMO_LEADS, DEMO_ICP).ranked.slice(0, 1).map((item) => ({ item })));
    expect(Object.keys(example)).toEqual(Object.keys(real));
    expect(example.source).toBe("pipefinch");
    for (const lead of example.leads) expect(Object.keys(lead)).toEqual(Object.keys(real.leads[0]));
  });
});

describe("sending", () => {
  const payload = buildPayload([{ item: jane, draft }]);

  it("posts the JSON to the address, with no credentials, no key and no redirect", async () => {
    const fetch = vi.fn(async () => new Response("ok"));
    vi.stubGlobal("fetch", fetch);
    expect(await sendToWebhook(HOOK, payload)).toEqual({ ok: true });
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(HOOK);
    expect(init).toMatchObject({ method: "POST", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", cache: "no-store" });
    expect(init.headers).toEqual({ "Content-Type": "application/json" });
    expect(JSON.parse(init.body as string)).toEqual(payload);
  });

  it("reports an error answer with its status", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("no", { status: 500 })));
    expect(await sendToWebhook(HOOK, payload)).toEqual({ ok: false, status: 500 });
  });

  it("reports a request that got no answer, and drops the error's own text", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError(`could not reach ${HOOK}`))));
    expect(await sendToWebhook(HOOK, payload)).toEqual({ ok: false, status: null });
  });

  it("does not even try an address that is not https", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect(await sendToWebhook("http://hooks.example.com/x", payload)).toEqual({ ok: false, status: null });
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("keeping the address in the browser", () => {
  function memory(start: Record<string, string> = {}) {
    const kept = new Map(Object.entries(start));
    const store: KeyStore = {
      getItem: (key) => kept.get(key) ?? null,
      setItem: (key, value) => void kept.set(key, value),
      removeItem: (key) => void kept.delete(key),
      key: (index) => [...kept.keys()][index] ?? null,
      get length() {
        return kept.size;
      },
    };
    return { store, kept };
  }

  it("saves an accepted address under Pipefinch's prefix, and 'delete everything' removes it", () => {
    const { store, kept } = memory();
    expect(WEBHOOK_KEY.startsWith(PREFIX)).toBe(true);
    expect(saveWebhook(store, HOOK)).toBe(true);
    expect(readWebhook(store)).toBe(HOOK);
    expect(deleteEverything(store)).toBe(true);
    expect(kept.size).toBe(0);
  });

  it("keeps and gives back only an https address", () => {
    const { store, kept } = memory({ [WEBHOOK_KEY]: "http://hooks.example.com/x" });
    expect(readWebhook(store)).toBeNull();
    kept.clear();
    expect(saveWebhook(store, "http://hooks.example.com/x")).toBe(false);
    expect(kept.size).toBe(0);
    saveWebhook(store, HOOK);
    forgetWebhook(store);
    expect(readWebhook(store)).toBeNull();
  });

  it("works without storage", () => {
    expect(readWebhook(null)).toBeNull();
    expect(saveWebhook(null, HOOK)).toBe(false);
    expect(() => forgetWebhook(null)).not.toThrow();
  });
});
