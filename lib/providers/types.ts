// A request a provider module has built. The modules only build and read; sending is someone else's job, behind the kill switch and the caps.
export type ProviderRequest = {
  method: "GET" | "POST";
  url: string;
  headers: Record<string, string>;
  body?: string;
};

export function requireKey(apiKey: string): string {
  const key = apiKey.trim();
  if (!key) throw new Error("An API key is required");
  return key;
}
