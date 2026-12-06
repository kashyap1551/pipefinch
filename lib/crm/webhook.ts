import { reasonLines } from "../csv/export";
import type { Draft } from "../email/draftTypes";
import { countryName } from "../leads/display";
import type { RankedLead } from "../ranking/rank";
import { PREFIX, type KeyStore } from "../workspace/store";

// Sending the picked leads to the user's OWN webhook (n8n, a CRM's workflow, anything that takes JSON). It runs in the browser, goes
// straight to the address the user gave, and only after the user confirmed. Pipefinch's server is not involved, and nothing here
// is ever given a key or the access code. The shape: docs/CRM-WEBHOOK.md.

export const WEBHOOK_KEY = `${PREFIX}webhook`;
const MAX_ADDRESS = 2000;
const TIMEOUT_MS = 20_000;

export type AddressProblem = "invalid" | "not_https" | "credentials";
export type CheckedAddress = { ok: true; url: string; host: string } | { ok: false; reason: AddressProblem };

/** The names a computer calls itself by. */
const OWN_COMPUTER: readonly string[] = ["localhost", "127.0.0.1"];
export const isOwnComputer = (hostname: string) => OWN_COMPUTER.includes(hostname);

/** The host name of the page that is asking. Outside a browser there is none. */
const currentPage = () => (typeof location === "undefined" ? "" : location.hostname);

/**
 * https only, with one exception, for trying a webhook out: plain http to this computer, and only from a page that itself runs on
 * this computer (the local dev server). On the live site, or any other, an http address is refused.
 */
export function checkWebhookUrl(text: string, page: string = currentPage()): CheckedAddress {
  const url = text.trim();
  if (url.length > MAX_ADDRESS || !URL.canParse(url)) return { ok: false, reason: "invalid" };
  const parsed = new URL(url);
  const local = parsed.protocol === "http:" && isOwnComputer(parsed.hostname) && isOwnComputer(page);
  if (parsed.protocol !== "https:" && !local) return { ok: false, reason: "not_https" };
  if (parsed.username || parsed.password) return { ok: false, reason: "credentials" };
  return { ok: true, url, host: parsed.host };
}

export type CrmLead = {
  fullName: string;
  firstName: string | null;
  lastName: string | null;
  jobTitle: string | null;
  company: string;
  companyDomain: string | null;
  /** The company's headquarters, not where the person lives. */
  companyCountry: string | null;
  linkedinUrl: string | null;
  reasons: string[];
  draftSubject: string | null;
  draftBody: string | null;
};

export type CrmPayload = { source: "pipefinch"; leads: CrmLead[] };

export type CrmItem = { item: RankedLead; draft?: Draft };

/** Every field is named here, one by one: nothing else of a record can ride along. No email address is sent. */
function crmLead({ item: { lead, reasons, notes }, draft }: CrmItem): CrmLead {
  const { person, company } = lead;
  return {
    fullName: person.fullName,
    firstName: person.firstName,
    lastName: person.lastName,
    jobTitle: person.jobTitle,
    company: company.name,
    companyDomain: company.domain,
    companyCountry: company.hqCountry ? countryName(company.hqCountry) : null,
    linkedinUrl: person.linkedinUrl ?? null,
    reasons: reasonLines(reasons, notes),
    draftSubject: draft?.subject ?? null,
    draftBody: draft?.body ?? null,
  };
}

export const buildPayload = (items: readonly CrmItem[]): CrmPayload => ({ source: "pipefinch", leads: items.map(crmLead) });

/** `status` null: no answer we could read (not reached, refused by the browser, or an address we do not send to). */
export type Sent = { ok: true } | { ok: false; status: number | null };

export async function sendToWebhook(address: string, payload: CrmPayload): Promise<Sent> {
  const checked = checkWebhookUrl(address);
  if (!checked.ok) return { ok: false, status: null };
  try {
    const response = await fetch(checked.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      // No cookies, no page address, and the leads never follow a redirect to somewhere else.
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok ? { ok: true } : { ok: false, status: response.status };
  } catch {
    // The error's own text is dropped: it can hold the address, which may carry a secret of the user's.
    return { ok: false, status: null };
  }
}

export function readWebhook(storage: KeyStore | null): string | null {
  try {
    const saved = storage?.getItem(WEBHOOK_KEY);
    const checked = saved ? checkWebhookUrl(saved) : null;
    return checked?.ok ? checked.url : null;
  } catch {
    return null;
  }
}

/** False when the address is not accepted or the browser did not keep it. */
export function saveWebhook(storage: KeyStore | null, address: string): boolean {
  const checked = checkWebhookUrl(address);
  if (!storage || !checked.ok) return false;
  try {
    storage.setItem(WEBHOOK_KEY, checked.url);
    return true;
  } catch {
    return false;
  }
}

export function forgetWebhook(storage: KeyStore | null): void {
  try {
    storage?.removeItem(WEBHOOK_KEY);
  } catch {
    // Nothing was kept that we could reach.
  }
}
