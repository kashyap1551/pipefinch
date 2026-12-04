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
