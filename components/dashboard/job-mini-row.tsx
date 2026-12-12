import { Badge } from "@/components/ui/badge";
import { ListItem } from "@/components/ui/list-item";
import { relativeTime } from "@/lib/time";
import type { jobs as jobsTable } from "@/lib/db/schema";

type JobRow = typeof jobsTable.$inferSelect;

export function JobMiniRow({ job }: { job: JobRow }) {
  return (
    <ListItem
      href={`/jobs/${job.id}`}
      title={job.title}
      meta={
        <>
          {job.company} · {relativeTime(job.postedAt)}
        </>
      }
      trailing={<Badge variant={job.matchScore >= 70 ? "success" : job.matchScore >= 40 ? "warning" : "outline"}>{job.matchScore}</Badge>}
    />
  );
}
