import fs from "node:fs";
import path from "node:path";
import { google } from "googleapis";
import { config, DATA_DIR } from "@/lib/config";

export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.compose",
  "https://www.googleapis.com/auth/calendar.readonly",
];

export const LOOPBACK_PORT = 53_682;
export const TOKEN_PATH = path.join(DATA_DIR, "google-token.json");

export function createOAuthClient() {
  if (!config.googleClientId || !config.googleClientSecret) {
    throw new Error("GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET are not set — see SETUP.md.");
  }
  return new google.auth.OAuth2(
    config.googleClientId,
    config.googleClientSecret,
    `http://127.0.0.1:${LOOPBACK_PORT}/oauth2callback`
  );
}

export function hasStoredToken(): boolean {
  return fs.existsSync(TOKEN_PATH);
}

export function loadStoredToken(): Record<string, unknown> | null {
  if (!hasStoredToken()) return null;
  return JSON.parse(fs.readFileSync(TOKEN_PATH, "utf-8"));
}

export function saveToken(token: object) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(TOKEN_PATH, JSON.stringify(token, null, 2), "utf-8");
}

/** Returns an authenticated client, auto-persisting refreshed tokens. Throws if `npm run auth:google` hasn't been run yet. */
export function getAuthenticatedClient() {
  const token = loadStoredToken();
  if (!token) {
    throw new Error("Not authenticated with Google yet — run `npm run auth:google` first (see SETUP.md).");
  }
  const client = createOAuthClient();
  client.setCredentials(token);
  client.on("tokens", (newTokens) => {
    saveToken({ ...token, ...newTokens });
  });
  return client;
}
