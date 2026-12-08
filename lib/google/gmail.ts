import { google } from "googleapis";
import { getAuthenticatedClient } from "./auth";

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
