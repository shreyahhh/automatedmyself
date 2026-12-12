import { BarChart3 } from "lucide-react";
import { db } from "@/lib/db/client";
import { jobs, emails } from "@/lib/db/schema";
import { computeFunnel, computeResponseStats, computeGroupedResponseStats } from "@/lib/jobs/analytics";
import { computeSkillGaps } from "@/lib/jobs/skillGaps";
import { extractSkills } from "@/lib/jobs/classify";
import { getResume } from "@/lib/profile";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { FunnelChart } from "@/components/analytics/funnel-chart";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const [allJobs, allEmails, resumeText] = await Promise.all([db.select().from(jobs), db.select().from(emails), getResume()]);
  const funnel = computeFunnel(allJobs);
  const response = computeResponseStats(allJobs, allEmails);
  const resumeSkills = new Set(extractSkills(resumeText).map((s) => s.toLowerCase()));
  const skillGaps = computeSkillGaps(allJobs, resumeSkills).slice(0, 8);
  const bySource = computeGroupedResponseStats(allJobs, allEmails, (j) => (j.sources as { name: string }[]).map((s) => s.name));
  const byRole = computeGroupedResponseStats(allJobs, allEmails, (j) => [j.roleCategory ?? "Other"]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader icon={BarChart3} title="Analytics" description="How your pipeline is moving, from the jobs you've tracked so far." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Response rate</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-3xl font-bold tracking-tight">{Math.round(response.responseRate * 100)}%</p>
            <p className="text-xs text-muted-foreground">
              {response.respondedCount} of {response.totalApplied} applied-or-further jobs got at least one linked email.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Median time to first reply</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-3xl font-bold tracking-tight">
              {response.medianDaysToFirstReply != null ? `${response.medianDaysToFirstReply.toFixed(1)}d` : "—"}
            </p>
            <p className="text-xs text-muted-foreground">
              Only across jobs still in &quot;Applied&quot; status, where the applied date is known for certain.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Total tracked</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-3xl font-bold tracking-tight">{allJobs.length}</p>
            <p className="text-xs text-muted-foreground">Jobs in your pipeline across every status.</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Funnel</CardTitle>
        </CardHeader>
        <CardContent>
          <FunnelChart stages={funnel} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Top skill gaps</CardTitle>
        </CardHeader>
        <CardContent>
          {skillGaps.length === 0 ? (
            <EmptyState title="No gaps to show yet" description="Either no jobs tracked, or your resume already covers everything they ask for." />
          ) : (
            <>
              <p className="mb-3 text-xs text-muted-foreground">
                Skills that show up in your tracked jobs but aren&apos;t in your resume, most common first — what to actually learn next.
              </p>
              <FunnelChart stages={skillGaps.map((g) => ({ status: `${g.skill} (${Math.round(g.pctOfJobs * 100)}%)`, count: g.count }))} />
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Response rate by source</CardTitle>
          </CardHeader>
          <CardContent>
            {bySource.length === 0 ? (
              <EmptyState title="No data yet" description="Nothing in Applied status or further with a known source." />
            ) : (
              <>
                <p className="mb-3 text-xs text-muted-foreground">
                  A job can have more than one source, so these can add up to more than your total applied — and a
                  rate from just one or two jobs is barely a signal yet.
                </p>
                <FunnelChart
                  stages={bySource.map((s) => ({ status: `${s.group} (${s.totalApplied} applied)`, count: Math.round(s.responseRate * 100) }))}
                />
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Response rate by role category</CardTitle>
          </CardHeader>
          <CardContent>
            {byRole.length === 0 ? (
              <EmptyState title="No data yet" description="Nothing in Applied status or further yet." />
            ) : (
              <FunnelChart
                stages={byRole.map((r) => ({ status: `${r.group} (${r.totalApplied} applied)`, count: Math.round(r.responseRate * 100) }))}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
