import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import type { IncomingMessage } from "node:http";
import { request } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import type { Readable } from "node:stream";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import { USER_AGENT, type Fetched, type Get } from "./site";

// The real reading of a page, server only. It connects to PUBLIC addresses only, and checks the address at the moment of
// connecting (not before), so a name cannot point somewhere else in between. It follows no redirect (lib/research/site.ts
// does, and checks each one), sends no cookie, and stops at the size and time it is given.

const notPublic = new BlockList();
// IANA's special-purpose ranges.
for (const [network, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) {
  notPublic.addSubnet(network, bits, "ipv4");
}
const globalV6 = new BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");
const notPublicV6 = new BlockList();
for (const [network, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]] as const) notPublicV6.addSubnet(network, bits, "ipv6");

export function isPublicAddress(address: string): boolean {
  const kind = isIP(address);
  if (kind === 4) return !notPublic.check(address, "ipv4");
  // Of IPv6 only global unicast is public; everything that stands for an IPv4 address lies outside it or in a blocked range.
  if (kind === 6) return globalV6.check(address, "ipv6") && !notPublicV6.check(address, "ipv6");
  return false;
}

type Resolve = (host: string, options: { all: true }, done: (error: NodeJS.ErrnoException | null, addresses: LookupAddress[]) => void) => void;

/** A name lookup that fails unless EVERY address of the name is public. */
export function publicLookup(resolve: Resolve = dnsLookup): LookupFunction {
  return (host, options, done) => {
    resolve(host, { all: true }, (error, addresses) => {
      if (error) return done(error, "", 4);
      if (!addresses.length || !addresses.every(({ address }) => isPublicAddress(address))) return done(new Error("The name points to a private address"), "", 4);
      if (options.all) done(null, addresses);
      else done(null, addresses[0].address, addresses[0].family);
    });
  };
}

function unpacked(response: IncomingMessage): Readable {
  const encoding = response.headers["content-encoding"]?.trim().toLowerCase();
  if (!encoding || encoding === "identity") return response;
  const unpack = encoding === "gzip" ? createGunzip() : encoding === "deflate" ? createInflate() : encoding === "br" ? createBrotliDecompress() : null;
  if (!unpack) throw new Error("The page is packed in a way we do not read");
  response.on("error", (error) => unpack.destroy(error));
  return response.pipe(unpack);
}

function decoded(bytes: Buffer, contentType: string): string {
  const charset = /charset=["']?([\w-]+)/i.exec(contentType)?.[1] ?? "utf-8";
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
}

export function getPublic(resolve?: Resolve): Get {
  const lookup = publicLookup(resolve);
  return (url, { timeoutMs, maxBytes }) =>
    new Promise<Fetched>((done, fail) => {
      // A number address skips the lookup, so it is refused here.
      if (url.protocol !== "https:" || url.port || url.username || url.password || isIP(url.hostname) || url.hostname.startsWith("[")) return fail(new Error("The address is refused"));
      const sent = request(url, { lookup, agent: false, signal: AbortSignal.timeout(timeoutMs), headers: { "User-Agent": USER_AGENT, Accept: "text/html,text/plain;q=0.9", "Accept-Language": "en", "Accept-Encoding": "gzip, br" } }, (response) => {
        const status = response.statusCode ?? 0;
        const contentType = String(response.headers["content-type"] ?? "");
        const location = response.headers.location;
        if (status !== 200) {
          response.destroy();
          return done({ status, contentType, body: "", ...(location ? { location } : {}) });
        }
        const parts: Buffer[] = [];
        let size = 0;
        const finish = () => done({ status, contentType, body: decoded(Buffer.concat(parts).subarray(0, maxBytes), contentType) });
        let stream: Readable;
        try {
          stream = unpacked(response);
        } catch (error) {
          response.destroy();
          return fail(error);
        }
        stream.on("data", (part: Buffer) => {
          parts.push(part);
          size += part.length;
          // Enough: the rest is not read.
          if (size >= maxBytes) {
            finish();
            stream.destroy();
            response.destroy();
          }
        });
        stream.on("end", finish);
        stream.on("error", fail);
      });
      sent.on("error", fail);
      sent.end();
    });
}
