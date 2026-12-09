import { createHash, timingSafeEqual } from "node:crypto";

/** Never store or compare the raw PIN — only this derived token. */
export function hashPin(pin: string): string {
  return createHash("sha256").update(`documents-pin:${pin}`).digest("hex");
}

export function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

/** True only when a PIN is actually configured and the submitted one matches it. */
export function pinMatches(submitted: string, expectedPin: string): boolean {
  if (!expectedPin) return false;
  return constantTimeEquals(hashPin(submitted), hashPin(expectedPin));
}
