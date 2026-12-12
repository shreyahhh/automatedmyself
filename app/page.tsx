import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { getDashboardData } from "@/lib/dashboard/summary";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { JobMiniRow } from "@/components/dashboard/job-mini-row";
import { NeedsAttention } from "@/components/dashboard/needs-attention";
import { StatTile } from "@/components/dashboard/stat-tile";
import { WeeklyDigest } from "@/components/dashboard/weekly-digest";
import { TrendsStrip } from "@/components/dashboard/trends-strip";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const {
    topNewJobs,
    needsFollowUp,
    activeProjects,
    postIdeas,
    draftPostsCount,
    needsAttention,
    greeting,
    firstName,
    trends,
    daysSinceApplication,
  } = await getDashboardData();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={LayoutDashboard}
        title="Dashboard"
        description={`${greeting}${firstName ? `, ${firstName}` : ""} — here's what needs a look today.`}
      />

      <TrendsStrip trends={trends} daysSinceApplication={daysSinceApplication} />

      <NeedsAttention items={needsAttention} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="New jobs today" value={topNewJobs.length} href="/jobs" />
        <StatTile label="Active projects" value={activeProjects.length} href="/projects" />
        <StatTile label="Draft posts" value={draftPostsCount} href="/posts" />
        <StatTile label="Needing follow-up" value={needsFollowUp.length} href="/jobs" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>New jobs in the last 24h (top {Math.min(10, topNewJobs.length)})</CardTitle>
        </CardHeader>
        <CardContent>
          {topNewJobs.length === 0 ? (
            <EmptyState title="Nothing new yet" description="Try Refresh on the Jobs page." />
          ) : (
            topNewJobs.map((job) => <JobMiniRow key={job.id} job={job} />)
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <WeeklyDigest />

        <Card>
          <CardHeader>
            <CardTitle>Post ideas</CardTitle>
          </CardHeader>
          <CardContent>
            {postIdeas.length === 0 ? (
              <EmptyState title="No draft ideas yet" description="Try the Post studio." />
            ) : (
              postIdeas.map((p) => (
                <p key={p.id} className="line-clamp-2 border-b border-border py-2 text-sm text-muted-foreground last:border-0">
                  {p.content}
                </p>
              ))
            )}
            <Link href="/posts" className="mt-2 inline-block text-xs text-primary hover:underline">
              Open post studio →
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
