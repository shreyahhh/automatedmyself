import { NextResponse } from "next/server";
import { pinConfigured, verifyPin, sessionToken, DOCUMENTS_AUTH_COOKIE } from "@/lib/documents/session";

export async function POST(req: Request) {
  if (!pinConfigured()) {
    return NextResponse.json({ error: "DOCUMENTS_PIN is not set in .env — see SETUP.md." }, { status: 400 });
  }

  const { pin } = await req.json();
  if (typeof pin !== "string" || !verifyPin(pin)) {
    return NextResponse.json({ error: "Incorrect passcode." }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  // No maxAge: a session cookie, cleared when the browser closes — "once per browser session".
  res.cookies.set(DOCUMENTS_AUTH_COOKIE, sessionToken(), { httpOnly: true, sameSite: "lax", path: "/" });
  return res;
}

/** Lock the Documents page again without closing the browser. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(DOCUMENTS_AUTH_COOKIE);
  return res;
}
