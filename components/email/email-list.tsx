"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { relativeTime } from "@/lib/time";
import type { emails as emailsTable, jobs as jobsTable } from "@/lib/db/schema";

type EmailRow = typeof emailsTable.$inferSelect;
type JobRow = typeof jobsTable.$inferSelect;

function suggestedStatus(subject: string, snippet: string): string | null {
  const text = `${subject} ${snippet}`.toLowerCase();
  if (/interview/.test(text)) return "Interviewing";
  if (/offer letter|we'd like to offer/.test(text)) return "Offer";
  return null;
}

export function EmailList() {
  const [emails, setEmails] = useState<EmailRow[]>([]);
  const [jobs, setJobs] = useState<Record<string, JobRow>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Record<string, string>>({});
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [emailRes, jobRes] = await Promise.all([fetch("/api/email"), fetch("/api/jobs?all=true")]);
    const emailData = await emailRes.json();
    const jobData = await jobRes.json();
    setEmails(emailData.emails);
    setJobs(Object.fromEntries((jobData.jobs as JobRow[]).map((j) => [j.id, j])));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function refresh() {
    setRefreshing(true);
    await fetch("/api/email/refresh", { method: "POST" });
    setRefreshing(false);
    await load();
  }

  async function saveDraft(email: EmailRow) {
    setStatus((s) => ({ ...s, [email.id]: "Saving…" }));
    const res = await fetch(`/api/email/${email.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ suggestedReply: drafts[email.id] ?? email.suggestedReply, saveDraft: true }),
    });
    const data = await res.json();
    setStatus((s) => ({ ...s, [email.id]: data.error ? data.error : "Saved as Gmail draft." }));
    await load();
  }

  async function applyStatusChange(email: EmailRow, newStatus: string) {
    await fetch(`/api/email/${email.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ statusChange: newStatus }),
    });
    setStatus((s) => ({ ...s, [email.id]: `Job moved to ${newStatus}.` }));
    await load();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Button onClick={refresh} disabled={refreshing}>
          {refreshing ? "Refreshing…" : "Refresh inbox"}
        </Button>
      </div>

      {emails.length === 0 && (
        <EmptyState icon={Mail} title="No priority emails yet" description="Click refresh to fetch and rank your inbox." />
      )}

      {emails.map((email) => {
        const job = email.linkedJobId ? jobs[email.linkedJobId] : undefined;
        const suggestion = suggestedStatus(email.subject, email.snippet);
        return (
          <Card key={email.id}>
            <CardHeader className="flex-row items-start justify-between gap-2">
              <div>
                <CardTitle className="text-sm">{email.subject}</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  {email.fromAddr} · {relativeTime(email.receivedAt)}
                </p>
              </div>
              <Badge variant={email.priorityScore >= 60 ? "success" : email.priorityScore >= 30 ? "warning" : "outline"}>
                {email.priorityScore}
              </Badge>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <p className="text-xs text-muted-foreground">{email.priorityReason}</p>
              <p className="text-sm">{email.summary}</p>

              {job && (
                <p className="text-xs">
                  Linked to{" "}
                  <Link href={`/jobs/${job.id}`} className="text-primary hover:underline">
                    {job.title} at {job.company}
                  </Link>{" "}
                  (status: {job.status})
                </p>
              )}

              {job && suggestion && job.status !== suggestion && (
                <Button size="sm" variant="outline" className="w-fit" onClick={() => applyStatusChange(email, suggestion)}>
                  Looks like {suggestion.toLowerCase()} → move job to {suggestion}?
                </Button>
              )}

              <Textarea
                rows={4}
                defaultValue={email.suggestedReply ?? ""}
                onChange={(e) => setDrafts((d) => ({ ...d, [email.id]: e.target.value }))}
              />
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(drafts[email.id] ?? email.suggestedReply ?? "")}>
                  Copy
                </Button>
                <Button size="sm" onClick={() => saveDraft(email)} disabled={email.draftSaved}>
                  {email.draftSaved ? "Draft saved" : "Save as Gmail draft"}
                </Button>
                <span className="text-xs text-muted-foreground">{status[email.id]}</span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
