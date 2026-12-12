"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonList } from "@/components/ui/skeleton";
import { ListItem } from "@/components/ui/list-item";
import { useToast } from "@/components/ui/toast";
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

function priorityVariant(score: number): "success" | "warning" | "outline" {
  return score >= 60 ? "success" : score >= 30 ? "warning" : "outline";
}

export function EmailList() {
  const { toast } = useToast();
  const [emails, setEmails] = useState<EmailRow[]>([]);
  const [jobs, setJobs] = useState<Record<string, JobRow>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    setLoading(true);
    const [emailRes, jobRes] = await Promise.all([fetch("/api/email"), fetch("/api/jobs?all=true")]);
    const emailData = await emailRes.json();
    const jobData = await jobRes.json();
    setEmails(emailData.emails);
    setJobs(Object.fromEntries((jobData.jobs as JobRow[]).map((j) => [j.id, j])));
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function isExpanded(email: EmailRow): boolean {
    // Top-priority emails are expanded by default; everything else starts collapsed
    // until clicked — was previously every email at full weight regardless of score.
    return expanded[email.id] ?? email.priorityScore >= 60;
  }

  async function refresh() {
    setRefreshing(true);
    await fetch("/api/email/refresh", { method: "POST" });
    setRefreshing(false);
    await load();
  }

  async function saveDraft(email: EmailRow) {
    const res = await fetch(`/api/email/${email.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ suggestedReply: drafts[email.id] ?? email.suggestedReply, saveDraft: true }),
    });
    const data = await res.json();
    toast(data.error ? data.error : "Saved as Gmail draft", data.error ? "error" : "success");
    await load();
  }

  async function applyStatusChange(email: EmailRow, newStatus: string) {
    await fetch(`/api/email/${email.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ statusChange: newStatus }),
    });
    toast(`Job moved to ${newStatus}`);
    await load();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Button onClick={refresh} disabled={refreshing}>
          {refreshing ? "Refreshing…" : "Refresh inbox"}
        </Button>
      </div>

      {loading ? (
        <SkeletonList rows={4} />
      ) : emails.length === 0 ? (
        <EmptyState icon={Mail} title="No priority emails yet" description="Click refresh to fetch and rank your inbox." />
      ) : (
        emails.map((email) => {
          const job = email.linkedJobId ? jobs[email.linkedJobId] : undefined;
          const suggestion = suggestedStatus(email.subject, email.snippet);

          if (!isExpanded(email)) {
            return (
              <Card
                key={email.id}
                role="button"
                tabIndex={0}
                className="cursor-pointer"
                onClick={() => setExpanded((s) => ({ ...s, [email.id]: true }))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setExpanded((s) => ({ ...s, [email.id]: true }));
                  }
                }}
              >
                <CardContent className="p-0">
                  <ListItem
                    className="border-0 px-4 py-3"
                    title={email.subject}
                    meta={
                      <>
                        {email.fromAddr} · {relativeTime(email.receivedAt)}
                      </>
                    }
                    trailing={<Badge variant={priorityVariant(email.priorityScore)}>{email.priorityScore}</Badge>}
                  />
                </CardContent>
              </Card>
            );
          }

          return (
            <Card key={email.id}>
              <CardHeader
                role="button"
                tabIndex={0}
                className="flex-row cursor-pointer items-start justify-between gap-2"
                onClick={() => setExpanded((s) => ({ ...s, [email.id]: false }))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setExpanded((s) => ({ ...s, [email.id]: false }));
                  }
                }}
              >
                <div>
                  <CardTitle className="text-sm">{email.subject}</CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {email.fromAddr} · {relativeTime(email.receivedAt)}
                  </p>
                </div>
                <Badge variant={priorityVariant(email.priorityScore)}>{email.priorityScore}</Badge>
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
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard.writeText(drafts[email.id] ?? email.suggestedReply ?? "");
                      toast("Copied to clipboard");
                    }}
                  >
                    Copy
                  </Button>
                  <Button size="sm" onClick={() => saveDraft(email)} disabled={email.draftSaved}>
                    {email.draftSaved ? "Draft saved" : "Save as Gmail draft"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
