import { cookies } from "next/headers";
import { config } from "@/lib/config";
import { hashPin, pinMatches, constantTimeEquals } from "@/lib/documents/pin";

export const DOCUMENTS_AUTH_COOKIE = "documents_auth";

/** The page refuses to unlock at all (not "open by default") when no PIN is set. */
export function pinConfigured(): boolean {
  return config.documentsPin.length > 0;
}

export function verifyPin(submitted: string): boolean {
  return pinMatches(submitted, config.documentsPin);
}

/** The token a successful unlock stores in the session cookie — never the raw PIN. */
export function sessionToken(): string {
  return hashPin(config.documentsPin);
}

/** No `next/headers` dependency in here means `pin.ts` stays unit-testable without a request context. */
export async function hasValidSession(): Promise<boolean> {
  if (!pinConfigured()) return false;
  const store = await cookies();
  const cookie = store.get(DOCUMENTS_AUTH_COOKIE)?.value;
  if (!cookie) return false;
  return constantTimeEquals(cookie, sessionToken());
}
