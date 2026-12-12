"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonList } from "@/components/ui/skeleton";
import { ListItem } from "@/components/ui/list-item";
import { useToast } from "@/components/ui/toast";
import { relativeTime } from "@/lib/time";
import type { emails as emailsTable, jobs as jobsTable } from "@/lib/db/schema";

type EmailRow = typeof emailsTable.$inferSelect;
type JobRow = typeof jobsTable.$inferSelect;

const OUTCOME_LABEL: Record<string, string> = {
  rejected: "Rejected",
  offer: "Offer",
  interviewing: "Interviewing",
  applied: "Applied",
};

const OUTCOME_TO_STATUS: Record<string, string> = {
  rejected: "Rejected",
  offer: "Offer",
  interviewing: "Interviewing",
};

function outcomeVariant(outcome: string): "destructive" | "success" | "warning" | "outline" {
  if (outcome === "rejected") return "destructive";
  if (outcome === "offer") return "success";
  if (outcome === "interviewing") return "warning";
  return "outline";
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
  const [jobRelatedOnly, setJobRelatedOnly] = useState(true);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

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

  async function deleteEmail(id: string) {
    await fetch(`/api/email/${id}`, { method: "DELETE" });
    setConfirmingDeleteId(null);
    toast("Removed from this list");
    await load();
  }

  // A linked job is also a strong job-related signal on its own — covers rows synced before the
  // jobRelated column existed (it defaults to false on those), so they don't vanish behind this
  // filter's default-on state until the next refresh recomputes it properly.
  const visible = jobRelatedOnly ? emails.filter((e) => e.jobRelated || e.linkedJobId !== null) : emails;
  const hiddenByFilterCount = emails.length - visible.length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={refresh} disabled={refreshing}>
          {refreshing ? "Refreshing…" : "Refresh inbox"}
        </Button>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <input type="checkbox" checked={jobRelatedOnly} onChange={(e) => setJobRelatedOnly(e.target.checked)} />
          Job-related only
          {jobRelatedOnly && hiddenByFilterCount > 0 && ` (${hiddenByFilterCount} hidden)`}
        </label>
      </div>

      {loading ? (
        <SkeletonList rows={4} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Mail}
          title={emails.length === 0 ? "No priority emails yet" : "No job-related emails"}
          description={
            emails.length === 0
              ? "Click refresh to fetch and rank your inbox."
              : "Nothing job-related right now — try turning off the filter to see everything."
          }
        />
      ) : (
        visible.map((email) => {
          const job = email.linkedJobId ? jobs[email.linkedJobId] : undefined;
          const suggestion = email.outcome ? OUTCOME_TO_STATUS[email.outcome] : undefined;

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
                    trailing={
                      <div className="flex items-center gap-1.5">
                        {email.outcome && <Badge variant={outcomeVariant(email.outcome)}>{OUTCOME_LABEL[email.outcome]}</Badge>}
                        <Badge variant={priorityVariant(email.priorityScore)}>{email.priorityScore}</Badge>
                      </div>
                    }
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
                <div className="flex items-center gap-1.5">
                  {email.outcome && <Badge variant={outcomeVariant(email.outcome)}>{OUTCOME_LABEL[email.outcome]}</Badge>}
                  <Badge variant={priorityVariant(email.priorityScore)}>{email.priorityScore}</Badge>
                </div>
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
                  <Button
                    size="sm"
                    variant={suggestion === "Rejected" ? "destructive" : "outline"}
                    className="w-fit"
                    onClick={() => applyStatusChange(email, suggestion)}
                  >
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
                  <Button size="sm" variant="ghost" onClick={() => setConfirmingDeleteId(email.id)}>
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })
      )}

      <Modal
        open={confirmingDeleteId !== null}
        onClose={() => setConfirmingDeleteId(null)}
        title="Remove this email?"
        description="This only hides it here — your Gmail connection is read-only, so the real email is never touched or deleted."
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setConfirmingDeleteId(null)}>
              Cancel
            </Button>
            <Button size="sm" variant="destructive" onClick={() => confirmingDeleteId && deleteEmail(confirmingDeleteId)}>
              Remove
            </Button>
          </>
        }
      />
    </div>
  );
}
