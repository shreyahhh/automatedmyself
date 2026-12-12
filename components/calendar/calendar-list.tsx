"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonList } from "@/components/ui/skeleton";
import { formatIST } from "@/lib/time";
import type { calendarEvents as calendarTable, jobs as jobsTable } from "@/lib/db/schema";

type EventRow = typeof calendarTable.$inferSelect;
type JobRow = typeof jobsTable.$inferSelect;

interface PrepData {
  matchReasons: { matches: string[]; gaps: string[] } | null;
  resumeBullets: string[];
  readyAnswersCount: number;
}

function dayLabel(iso: string): string {
  const todayKey = formatIST(new Date().toISOString(), "yyyy-MM-dd");
  const tomorrowKey = formatIST(new Date(Date.now() + 86400000).toISOString(), "yyyy-MM-dd");
  const key = formatIST(iso, "yyyy-MM-dd");
  if (key === todayKey) return "Today";
  if (key === tomorrowKey) return "Tomorrow";
  return formatIST(iso, "EEEE d MMM");
}

export function CalendarList() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [jobs, setJobs] = useState<Record<string, JobRow>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [prepOpenFor, setPrepOpenFor] = useState<string | null>(null);
  const [prepData, setPrepData] = useState<Record<string, PrepData>>({});
  const [prepLoading, setPrepLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [evRes, jobRes] = await Promise.all([fetch("/api/calendar"), fetch("/api/jobs?all=true")]);
    const evData = await evRes.json();
    const jobData = await jobRes.json();
    setEvents(evData.events);
    setJobs(Object.fromEntries((jobData.jobs as JobRow[]).map((j) => [j.id, j])));
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function refresh() {
    setRefreshing(true);
    await fetch("/api/calendar/refresh", { method: "POST" });
    setRefreshing(false);
    await load();
  }

  async function togglePrep(eventId: string, jobId: string) {
    if (prepOpenFor === eventId) {
      setPrepOpenFor(null);
      return;
    }
    setPrepOpenFor(eventId);
    if (!prepData[jobId]) {
      setPrepLoading(true);
      const res = await fetch(`/api/calendar/prep/${jobId}`);
      const data = await res.json();
      setPrepData((d) => ({ ...d, [jobId]: data }));
      setPrepLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Button onClick={refresh} disabled={refreshing} className="w-fit">
        {refreshing ? "Refreshing…" : "Refresh calendar"}
      </Button>

      {loading ? (
        <SkeletonList rows={3} />
      ) : events.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No events in the next 7 days" description="Click refresh to pull from your calendar." />
      ) : (
        Object.entries(
          events.reduce<Record<string, EventRow[]>>((groups, event) => {
            const label = dayLabel(event.start);
            (groups[label] ??= []).push(event);
            return groups;
          }, {})
        ).map(([label, dayEvents]) => (
          <div key={label} className="flex flex-col gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</h2>
            {dayEvents.map((event) => {
              const job = event.linkedJobId ? jobs[event.linkedJobId] : undefined;
              const showPrep = event.isInterview && job;
              const prep = job ? prepData[job.id] : undefined;
              return (
                <Card key={event.id}>
                  <CardContent className="flex flex-col gap-2 pt-4">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="font-medium">{event.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatIST(event.start, "HH:mm")} – {formatIST(event.end, "HH:mm")}
                        </p>
                        {job && (
                          <p className="mt-1 text-xs">
                            <Link href={`/jobs/${job.id}`} className="text-primary hover:underline">
                              {job.title} at {job.company}
                            </Link>
                          </p>
                        )}
                      </div>
                      {event.isInterview && <Badge variant="warning">Interview</Badge>}
                    </div>

                    {showPrep && (
                      <Button size="sm" variant="outline" className="w-fit" onClick={() => togglePrep(event.id, job.id)}>
                        {prepOpenFor === event.id ? "Hide prep" : "Prep for this interview"}
                      </Button>
                    )}

                    {showPrep && prepOpenFor === event.id && (
                      <div className="flex flex-col gap-2 rounded-md border border-border bg-muted/40 p-3 text-xs">
                        {prepLoading && !prep ? (
                          <p className="text-muted-foreground">Loading…</p>
                        ) : (
                          prep && (
                            <>
                              {prep.matchReasons && (
                                <div>
                                  <p className="font-medium">Why you&apos;re a match</p>
                                  <ul className="mt-1 list-inside list-disc text-muted-foreground">
                                    {prep.matchReasons.matches.map((m, i) => (
                                      <li key={`m-${i}`}>+ {m}</li>
                                    ))}
                                    {prep.matchReasons.gaps.map((g, i) => (
                                      <li key={`g-${i}`}>− {g}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              {prep.resumeBullets.length > 0 && (
                                <div>
                                  <p className="font-medium">Resume bullets worth bringing up</p>
                                  <ul className="mt-1 list-inside list-disc text-muted-foreground">
                                    {prep.resumeBullets.map((b, i) => (
                                      <li key={i}>{b}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              <p className="text-muted-foreground">
                                You have {prep.readyAnswersCount} answer(s) ready in the{" "}
                                <Link href="/answers" className="text-primary hover:underline">
                                  Answer Bank
                                </Link>{" "}
                                — worth a quick review.
                              </p>
                            </>
                          )
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ))
      )}
    </div>
  );
}
