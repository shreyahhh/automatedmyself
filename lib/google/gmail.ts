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

/** Senders known to send job-alert digests — used to scope the Gmail query, not an exhaustive list. */
const JOB_ALERT_SENDER_DOMAINS = ["linkedin.com", "naukri.com", "indeed.com", "internshala.com", "shine.com", "monsterindia.com", "foundit.in"];

const GENERIC_LINK_TEXT = new Set([
  "view job", "apply now", "see more", "view all jobs", "unsubscribe",
  "view in browser", "manage preferences", "learn more", "view profile", "see all jobs",
]);

interface GmailPart {
  mimeType?: string | null;
  body?: { data?: string | null } | null;
  parts?: GmailPart[] | null;
}

function decodeBase64Url(data: string): string {
  return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf-8");
}

/** Depth-first search for the first HTML part, falling back to plain text. */
function findBodyHtml(payload: GmailPart | null | undefined): string | null {
  if (!payload) return null;
  if (payload.mimeType === "text/html" && payload.body?.data) return decodeBase64Url(payload.body.data);
  for (const part of payload.parts ?? []) {
    const found = findBodyHtml(part);
    if (found) return found;
  }
  if (payload.mimeType === "text/plain" && payload.body?.data) return decodeBase64Url(payload.body.data);
  return null;
}

function stripTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface JobAlertCandidate {
  title: string;
  company: string;
  url: string;
  snippet: string;
  postedAt: string;
}

/** Best-effort: job-alert digest emails aren't structured data, so this extracts anchors that look like job links. */
function extractJobLinks(html: string): { title: string; company: string; url: string }[] {
  const results: { title: string; company: string; url: string }[] = [];
  const anchorRe = /<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRe.exec(html))) {
    const href = match[1]!;
    const text = stripTags(match[2]!);
    if (!/\/job|\/viewjob|\/internship/i.test(href)) continue;
    if (text.length < 8 || GENERIC_LINK_TEXT.has(text.toLowerCase())) continue;
    const parts = text.split(/\s+(?:at|@|-|·)\s+/);
    results.push({ title: parts[0]!.trim(), company: parts[1]?.trim() || "Unknown company", url: href });
  }
  return results;
}

/**
 * Scans recent job-alert emails (LinkedIn/Naukri/Indeed/Internshala/Shine/Monster) for job links —
 * your own inbox, already authorized by the existing `gmail.readonly` scope, no new permission needed.
 * Digest emails are unstructured HTML, so this is a best-effort anchor-text parse (same spirit as the
 * HN "Who is hiring" parser) — titles/companies can be rough, and a sender not in the list is missed.
 */
export async function listJobAlertCandidates(maxMessages = 20): Promise<JobAlertCandidate[]> {
  const cached = await cachedCall<JobAlertCandidate[]>({ cacheKey: "gmail:job-alerts", source: "gmail" }, async () => {
    const auth = getAuthenticatedClient();
    const gmail = google.gmail({ version: "v1", auth });

    const senderQuery = JOB_ALERT_SENDER_DOMAINS.map((d) => `from:${d}`).join(" OR ");
    const list = await gmail.users.messages.list({ userId: "me", maxResults: maxMessages, q: `(${senderQuery}) newer_than:7d` });
    const ids = list.data.messages ?? [];

    const byUrl = new Map<string, JobAlertCandidate>();
    for (const { id } of ids) {
      if (!id) continue;
      const msg = await gmail.users.messages.get({ userId: "me", id, format: "full" });
      const html = findBodyHtml(msg.data.payload);
      if (!html) continue;
      const postedAt = new Date(Number(msg.data.internalDate ?? Date.now())).toISOString();
      for (const link of extractJobLinks(html)) {
        if (!byUrl.has(link.url)) byUrl.set(link.url, { ...link, snippet: msg.data.snippet ?? "", postedAt });
      }
    }
    return Array.from(byUrl.values());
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
