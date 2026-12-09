import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { emails, jobs, calendarEvents } from "@/lib/db/schema";
import { getSettings } from "@/lib/settings";
import { computeEmailPriority, isNewsletterOrPromo } from "@/lib/email/priority";
import { summarize, templateReply } from "@/lib/email/replyTemplate";
import { MOCK_EMAILS, MOCK_CALENDAR_EVENTS, hoursAgoIso } from "@/lib/email/mock";
import { listRecentMessages, listSentRecipients } from "@/lib/google/gmail";
import { listUpcomingEvents } from "@/lib/google/calendar";

const PIPELINE_STATUSES = ["Applied", "Interviewing", "Offer"];

async function activeJobCompanies(): Promise<{ company: string; id: string }[]> {
  const rows = await db.select({ id: jobs.id, company: jobs.company, status: jobs.status }).from(jobs).where(inArray(jobs.status, PIPELINE_STATUSES));
  return rows.map((r) => ({ id: r.id, company: r.company }));
}

export interface EmailRefreshResult {
  processed: number;
  hidden: number;
  sourceErrors: string[];
}

export async function refreshEmails(): Promise<EmailRefreshResult> {
  const settings = await getSettings();
  const sourceErrors: string[] = [];
  const jobCompanies = await activeJobCompanies();
  const companyNames = jobCompanies.map((j) => j.company);
  // Mock mode assumes one prior reply thread; live mode scans `in:sent` for real recipients.
  const repliedToSenders = new Set<string>(settings.mockMode ? ["arjun.mehta@example.com"] : []);
  if (!settings.mockMode) {
    try {
      for (const recipient of await listSentRecipients(100)) repliedToSenders.add(recipient);
    } catch (err) {
      sourceErrors.push((err as Error).message);
    }
  }

  let raw: { gmailId: string; threadId: string; subject: string; from: string; snippet: string; labelIds: string[]; receivedAt: string }[];

  if (settings.mockMode) {
    raw = MOCK_EMAILS.map((m) => ({
      gmailId: m.gmailId,
      threadId: m.threadId,
      subject: m.subject,
      from: m.from,
      snippet: m.snippet,
      labelIds: m.labelIds,
      receivedAt: hoursAgoIso(m.hoursAgo),
    }));
  } else {
    try {
      const messages = await listRecentMessages(30);
      raw = messages.map((m) => ({
        gmailId: m.id,
        threadId: m.threadId,
        subject: m.subject,
        from: m.from,
        snippet: m.snippet,
        labelIds: m.labelIds,
        receivedAt: new Date(Number(m.internalDate)).toISOString(),
      }));
    } catch (err) {
      sourceErrors.push((err as Error).message);
      raw = [];
    }
  }

  let processed = 0;
  let hidden = 0;

  for (const m of raw) {
    if (isNewsletterOrPromo(m.labelIds, m.from, m.snippet)) {
      hidden += 1;
      continue;
    }

    const priority = computeEmailPriority({
      subject: m.subject,
      snippet: m.snippet,
      fromAddr: m.from,
      labelIds: m.labelIds,
      jobCompanies: companyNames,
      repliedToSenders,
    });
    const linkedJob = priority.linkedCompany ? jobCompanies.find((j) => j.company === priority.linkedCompany) : undefined;

    const [existing] = await db.select().from(emails).where(eq(emails.gmailId, m.gmailId)).limit(1);
    const row = {
      gmailId: m.gmailId,
      threadId: m.threadId,
      subject: m.subject,
      fromAddr: m.from,
      snippet: m.snippet,
      priorityScore: priority.score,
      priorityReason: priority.reason,
      linkedJobId: linkedJob?.id ?? null,
      summary: summarize(m.subject, m.snippet),
      suggestedReply: templateReply(m.from, m.subject, priority.linkedCompany),
      receivedAt: m.receivedAt,
    };

    if (existing) {
      await db.update(emails).set(row).where(eq(emails.id, existing.id)); // draftSaved left untouched
    } else {
      await db.insert(emails).values({ id: randomUUID(), ...row, draftSaved: false });
    }
    processed += 1;
  }

  return { processed, hidden, sourceErrors };
}

export interface CalendarRefreshResult {
  processed: number;
  sourceErrors: string[];
}

export async function refreshCalendar(): Promise<CalendarRefreshResult> {
  const settings = await getSettings();
  const sourceErrors: string[] = [];
  const jobCompanies = await activeJobCompanies();

  let raw: { googleEventId: string; title: string; start: string; end: string; company: string | null }[];

  if (settings.mockMode) {
    raw = MOCK_CALENDAR_EVENTS;
  } else {
    try {
      const events = await listUpcomingEvents(7);
      raw = events.map((e) => ({ googleEventId: e.id, title: e.title, start: e.start, end: e.end, company: null }));
    } catch (err) {
      sourceErrors.push((err as Error).message);
      raw = [];
    }
  }

  let processed = 0;
  for (const e of raw) {
    const isInterview = /interview/i.test(e.title);
    const linkedJob = e.company ? jobCompanies.find((j) => j.company === e.company) : undefined;
    const explicitByTitle = !linkedJob ? jobCompanies.find((j) => e.title.toLowerCase().includes(j.company.toLowerCase())) : undefined;

    const [existing] = await db.select().from(calendarEvents).where(eq(calendarEvents.googleEventId, e.googleEventId)).limit(1);
    const row = {
      title: e.title,
      start: e.start,
      end: e.end,
      isInterview,
      linkedJobId: (linkedJob ?? explicitByTitle)?.id ?? null,
    };
    if (existing) {
      await db.update(calendarEvents).set(row).where(eq(calendarEvents.id, existing.id));
    } else {
      await db.insert(calendarEvents).values({ id: randomUUID(), googleEventId: e.googleEventId, ...row });
    }
    processed += 1;
  }

  return { processed, sourceErrors };
}
