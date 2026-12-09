import { google } from "googleapis";
import { getAuthenticatedClient } from "./auth";
import { cachedCall } from "@/lib/cache/httpCache";

export interface GmailMessage {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  snippet: string;
  internalDate: string; // epoch ms as string
  labelIds: string[];
}

function headerValue(headers: { name?: string | null; value?: string | null }[] | undefined, name: string): string {
  return headers?.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? "";
}

export async function listRecentMessages(maxResults = 30): Promise<GmailMessage[]> {
  const cached = await cachedCall<GmailMessage[]>({ cacheKey: "gmail:recent-messages", source: "gmail" }, async () => {
    const auth = getAuthenticatedClient();
    const gmail = google.gmail({ version: "v1", auth });

    const list = await gmail.users.messages.list({ userId: "me", maxResults, q: "newer_than:14d" });
    const ids = list.data.messages ?? [];

    const messages: GmailMessage[] = [];
    for (const { id } of ids) {
      if (!id) continue;
      const msg = await gmail.users.messages.get({ userId: "me", id, format: "metadata", metadataHeaders: ["From", "Subject"] });
      messages.push({
        id,
        threadId: msg.data.threadId ?? id,
        subject: headerValue(msg.data.payload?.headers, "Subject"),
        from: headerValue(msg.data.payload?.headers, "From"),
        snippet: msg.data.snippet ?? "",
        internalDate: msg.data.internalDate ?? String(Date.now()),
        labelIds: msg.data.labelIds ?? [],
      });
    }
    return messages;
  });
  return cached ?? [];
}

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/g;

/** Pulls every address out of a (possibly multi-recipient, "Name <email>" style) header value. */
export function extractEmailAddresses(headerText: string): string[] {
  return Array.from(new Set(Array.from(headerText.matchAll(EMAIL_RE), (m) => m[0].toLowerCase())));
}

/**
 * Scans `in:sent` for addresses you've replied to before, to feed the email
 * priority scorer's "you've replied to this sender before" signal in live mode.
 * Cached like every other external call — see `lib/cache/httpCache.ts`.
 */
export async function listSentRecipients(maxResults = 100): Promise<string[]> {
  const cached = await cachedCall<string[]>({ cacheKey: "gmail:sent-recipients", source: "gmail" }, async () => {
    const auth = getAuthenticatedClient();
    const gmail = google.gmail({ version: "v1", auth });

    const list = await gmail.users.messages.list({ userId: "me", maxResults, q: "in:sent newer_than:90d" });
    const ids = list.data.messages ?? [];

    const recipients = new Set<string>();
    for (const { id } of ids) {
      if (!id) continue;
      const msg = await gmail.users.messages.get({ userId: "me", id, format: "metadata", metadataHeaders: ["To"] });
      const to = headerValue(msg.data.payload?.headers, "To");
      for (const addr of extractEmailAddresses(to)) recipients.add(addr);
    }
    return Array.from(recipients);
  });
  return cached ?? [];
}

function buildRawMessage(to: string, subject: string, body: string, threadId?: string): string {
  const lines = [`To: ${to}`, `Subject: ${subject}`, "Content-Type: text/plain; charset=utf-8", "", body];
  const raw = lines.join("\r\n");
  return Buffer.from(raw).toString("base64url");
}

/** Creates a Gmail DRAFT only — never sends. */
export async function createGmailDraft(to: string, subject: string, body: string, threadId?: string): Promise<string> {
  const auth = getAuthenticatedClient();
  const gmail = google.gmail({ version: "v1", auth });
  const raw = buildRawMessage(to, subject, body, threadId);
  const res = await gmail.users.drafts.create({
    userId: "me",
    requestBody: { message: { raw, threadId } },
  });
  return res.data.id ?? "";
}
