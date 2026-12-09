import { db } from "@/lib/db/client";
import { jobs, emails } from "@/lib/db/schema";
import { computeFunnel, computeResponseStats } from "@/lib/jobs/analytics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FunnelChart } from "@/components/analytics/funnel-chart";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const [allJobs, allEmails] = await Promise.all([db.select().from(jobs), db.select().from(emails)]);
  const funnel = computeFunnel(allJobs);
  const response = computeResponseStats(allJobs, allEmails);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Analytics</h1>
      <p className="text-sm text-muted-foreground">How your pipeline is moving, from the jobs you&apos;ve tracked so far.</p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Response rate</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{Math.round(response.responseRate * 100)}%</p>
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
            <p className="text-2xl font-semibold">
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
            <p className="text-2xl font-semibold">{allJobs.length}</p>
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
    </div>
  );
}
