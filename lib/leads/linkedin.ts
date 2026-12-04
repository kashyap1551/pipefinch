import type { Lead } from "./types";

/**
 * The address "Open on LinkedIn" may open, or null. Only a secure address on linkedin.com, so that the button never leads somewhere
 * else under that name (an imported file can hold anything). A demo lead's invented profile address on the example domain also opens.
 */
export function openableLinkedIn(lead: Lead): string | null {
  const address = lead.person.linkedinUrl;
  if (!address || !URL.canParse(address)) return null;
  const { protocol, hostname } = new URL(address);
  const real = hostname === "linkedin.com" || hostname.endsWith(".linkedin.com");
  const invented = lead.source === "demo" && hostname === "linkedin.example.com";
  return protocol === "https:" && (real || invented) ? address : null;
}

/** What a lead's panel shows for the profile: a link, or for a demo lead only that the address is invented (it does not load). */
export function linkedInOf(lead: Lead): { kind: "link"; href: string } | { kind: "invented" } | null {
  const href = openableLinkedIn(lead);
  if (!href) return null;
  return lead.source === "demo" ? { kind: "invented" } : { kind: "link", href };
}
