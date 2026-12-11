// Which web addresses research may read (PF-73). The web address of a company comes from a lead record, which a user can write,
// so nothing is trusted: https only and a public domain name only here, and only public network addresses in lib/research/net.ts,
// so that a made-up lead cannot make the server read its own network. Pure; safe to load in the browser.

/** Endings that never name a public website (RFC 6761, RFC 8375 and the usual private ones). */
const PRIVATE_ENDINGS = ["localhost", "local", "internal", "intranet", "lan", "home", "corp", "arpa", "onion", "test", "invalid"];

/** The domain of a record as a plain host name without "www.", or null when it is not a public website's. */
export function companyHost(domain: string | null | undefined): string | null {
  const given = domain?.trim().toLowerCase() ?? "";
  if (!given || /\s/.test(given)) return null;
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//.test(given) ? given : `https://${given}`);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol) || url.port || url.username || url.password) return null;
  const host = url.hostname.replace(/\.$/, "").replace(/^www\./, "");
  const labels = host.split(".");
  // At least a name and an ending, the ending with a letter in it: so no bare word and no number address (the URL parser writes
  // every form of an IPv4 address with a number at its end, and an IPv6 one in brackets).
  if (labels.length < 2 || !labels.every((label) => /^[a-z0-9_-]{1,63}$/.test(label)) || !/[a-z]/.test(labels.at(-1)!)) return null;
  return PRIVATE_ENDINGS.includes(labels.at(-1)!) ? null : host;
}

/** An https page on the company's own domain or one under it. */
export function onSite(url: URL, host: string): boolean {
  return url.protocol === "https:" && !url.port && !url.username && !url.password && (url.hostname === host || url.hostname.endsWith(`.${host}`));
}
