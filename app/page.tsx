import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { getDashboardData } from "@/lib/dashboard/summary";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { JobMiniRow } from "@/components/dashboard/job-mini-row";
import { WeeklyDigest } from "@/components/dashboard/weekly-digest";
import { formatIST, relativeTime } from "@/lib/time";
import { findPillar } from "@/lib/posts/pillars";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { topNewJobs, needsFollowUp, topEmails, todaysEvents, activeProjects, postIdeas } = await getDashboardData();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader icon={LayoutDashboard} title="Dashboard" description="Your morning screen — everything that needs a look today." />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <WeeklyDigest />

        <Card>
          <CardHeader>
            <CardTitle>New jobs in the last 24h (top {Math.min(10, topNewJobs.length)})</CardTitle>
          </CardHeader>
          <CardContent>
            {topNewJobs.length === 0 && <p className="text-sm text-muted-foreground">Nothing new — try Refresh on the Jobs page.</p>}
            {topNewJobs.map((job) => (
              <JobMiniRow key={job.id} job={job} />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Applications needing follow-up</CardTitle>
          </CardHeader>
          <CardContent>
            {needsFollowUp.length === 0 && <p className="text-sm text-muted-foreground">Nothing overdue — nice.</p>}
            {needsFollowUp.map((job) => (
              <div key={job.id} className="flex items-center justify-between border-b border-border py-2 text-sm last:border-0">
                <div>
                  <Link href={`/jobs/${job.id}`} className="font-medium hover:underline">
                    {job.title}
                  </Link>
                  <span className="text-muted-foreground"> · {job.company}</span>
                </div>
                <span className="text-xs text-muted-foreground">Applied {relativeTime(job.statusUpdatedAt)}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top priority emails</CardTitle>
          </CardHeader>
          <CardContent>
            {topEmails.length === 0 && <p className="text-sm text-muted-foreground">No emails yet — try Refresh on the Email page.</p>}
            {topEmails.map((email) => (
              <div key={email.id} className="flex items-start justify-between gap-2 border-b border-border py-2 text-sm last:border-0">
                <div>
                  <p className="font-medium">{email.subject}</p>
                  <p className="text-xs text-muted-foreground">{email.priorityReason}</p>
                </div>
                <Badge variant={email.priorityScore >= 60 ? "success" : "outline"}>{email.priorityScore}</Badge>
              </div>
            ))}
            {topEmails.length > 0 && (
              <Link href="/email" className="mt-2 inline-block text-xs text-primary hover:underline">
                See all →
              </Link>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s calendar</CardTitle>
          </CardHeader>
          <CardContent>
            {todaysEvents.length === 0 && <p className="text-sm text-muted-foreground">Nothing on the calendar today.</p>}
            {todaysEvents.map((event) => (
              <div key={event.id} className="flex items-center justify-between border-b border-border py-2 text-sm last:border-0">
                <span>{event.title}</span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  {formatIST(event.start, "HH:mm")}
                  {event.isInterview && <Badge variant="warning">Interview</Badge>}
                </span>
              </div>
            ))}
            <Link href="/calendar" className="mt-2 inline-block text-xs text-primary hover:underline">
              See full week →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Active GitHub projects</CardTitle>
          </CardHeader>
          <CardContent>
            {activeProjects.length === 0 && <p className="text-sm text-muted-foreground">No active projects — try Refresh on the Projects page.</p>}
            {activeProjects.map((p) => (
              <div key={p.id} className="flex items-center justify-between border-b border-border py-2 text-sm last:border-0">
                <Link href="/projects" className="font-medium hover:underline">
                  {p.name}
                </Link>
                <span className="text-xs text-muted-foreground">{p.completionPct}% · {relativeTime(p.lastCommitAt)}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>3 post ideas for today</CardTitle>
          </CardHeader>
          <CardContent>
            {postIdeas.length === 0 && <p className="text-sm text-muted-foreground">No draft ideas yet — try the Post studio.</p>}
            {postIdeas.map((p) => (
              <div key={p.id} className="border-b border-border py-2 text-sm last:border-0">
                <Badge variant="outline" className="mb-1">
                  {findPillar(p.pillar)?.label ?? p.pillar}
                </Badge>
                <p className="line-clamp-2 text-muted-foreground">{p.content}</p>
              </div>
            ))}
            <Link href="/posts" className="mt-2 inline-block text-xs text-primary hover:underline">
              Open post studio →
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
