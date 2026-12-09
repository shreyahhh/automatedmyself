import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { relativeTime } from "@/lib/time";
import type { jobs as jobsTable } from "@/lib/db/schema";

type JobRow = typeof jobsTable.$inferSelect;

export function JobMiniRow({ job }: { job: JobRow }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border py-2 text-sm last:border-0">
      <div>
        <Link href={`/jobs/${job.id}`} className="font-medium hover:underline">
          {job.title}
        </Link>
        <span className="text-muted-foreground"> · {job.company}</span>
        <span className="ml-2 text-xs text-muted-foreground">{relativeTime(job.postedAt)}</span>
      </div>
      <Badge variant={job.matchScore >= 70 ? "success" : job.matchScore >= 40 ? "warning" : "outline"}>{job.matchScore}</Badge>
    </div>
  );
}
