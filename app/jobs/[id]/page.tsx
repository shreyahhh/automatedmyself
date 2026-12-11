import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/lib/db/client";
import { jobs } from "@/lib/db/schema";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { StatusControl } from "@/components/jobs/status-control";
import { relativeTime, formatIST } from "@/lib/time";
import { ApplicationKit } from "@/components/kit/application-kit";

export const dynamic = "force-dynamic";

export default async function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [job] = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
  if (!job) notFound();

  const sources = job.sources as { name: string; url: string }[];
  const matchReasons = job.matchReasons as { matches: string[]; gaps: string[] } | null;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={job.title}
        description={
          <span className="inline-flex items-center gap-2">
            {job.company} · {job.location ?? "Location unknown"} <Badge variant="outline">{job.workMode}</Badge>
          </span>
        }
        actions={<StatusControl jobId={job.id} initialStatus={job.status} />}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Salary</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {job.salaryMin != null ? (
              <p>
                {job.salaryCurrency === "INR" ? `₹${(job.salaryMin / 100000).toFixed(1)}L` : job.salaryMin.toLocaleString()}
                {job.salaryMax ? ` – ${job.salaryCurrency === "INR" ? `₹${(job.salaryMax / 100000).toFixed(1)}L` : job.salaryMax.toLocaleString()}` : ""}
                {job.salaryCurrency !== "INR" ? ` ${job.salaryCurrency}` : ""} (listed)
              </p>
            ) : job.salaryEstimatedMinLpa != null ? (
              <div>
                <p>
                  ₹{job.salaryEstimatedMinLpa}L – ₹{job.salaryEstimatedMaxLpa}L{" "}
                  <Badge variant="warning">estimated</Badge>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{job.salaryEstimationReason}</p>
              </div>
            ) : (
              <p className="text-muted-foreground">No salary information</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-baseline gap-1.5">
              Match score:
              <span className="font-mono text-base font-bold text-primary">
                <AnimatedNumber value={job.matchScore} />
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {matchReasons?.matches.map((m, i) => (
              <p key={i} className="text-emerald-700 dark:text-emerald-400">
                + {m}
              </p>
            ))}
            {matchReasons?.gaps.map((g, i) => (
              <p key={i} className="text-amber-700 dark:text-amber-400">
                − {g}
              </p>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Posted / sources</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <p>{job.dateUnknown || !job.postedAt ? "Date unknown" : `${relativeTime(job.postedAt)} (${formatIST(job.postedAt)})`}</p>
            <div className="mt-2 flex flex-col gap-1">
              {sources.map((s, i) => (
                <a key={i} href={s.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                  {s.name} ↗
                </a>
              ))}
            </div>
            <a href={job.applyUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block font-medium text-primary hover:underline">
              Apply ↗
            </a>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Description</CardTitle>
        </CardHeader>
        <CardContent className="whitespace-pre-wrap text-sm text-muted-foreground">{job.description}</CardContent>
      </Card>

      <ApplicationKit jobId={job.id} />
    </div>
  );
}
