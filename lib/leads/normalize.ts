// Small, strict tidying of provider values. Anything that cannot be read becomes "not stated".

const DOMAIN = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export function normalizeDomain(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const host = raw
    .trim()
    .toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, "")
    .split(/[/?#]/)[0]
    .replace(/^www\./, "");
  return DOMAIN.test(host) ? host : null;
}

/** Providers give profile addresses without a scheme. Only web addresses come out of here. */
export function httpsUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const bare = raw.trim().replace(/^https?:\/\//i, "");
  if (!bare || /^[a-z][a-z0-9+.-]*:/i.test(bare)) return undefined;
  const [host, ...path] = bare.split("/");
  if (!DOMAIN.test(host.toLowerCase())) return undefined;
  return `https://${[host.toLowerCase(), ...path].join("/")}`;
}
