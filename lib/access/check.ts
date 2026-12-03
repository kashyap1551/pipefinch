import { createHash, timingSafeEqual } from "node:crypto";

/** "none": no owner access (nobody sent a code, or none is configured). "wrong": a code was sent and it is not the code. */
export type Access = "granted" | "none" | "wrong";

// Hashing first gives two values of equal length, so the comparison takes the same time whatever was sent.
const digest = (text: string) => createHash("sha256").update(text, "utf8").digest();

export function checkAccess(configured: string | undefined, sent: string | null): Access {
  const code = configured?.trim();
  if (!code || !sent) return "none";
  return timingSafeEqual(digest(code), digest(sent)) ? "granted" : "wrong";
}
