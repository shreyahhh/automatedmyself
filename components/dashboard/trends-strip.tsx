import { Card, CardContent } from "@/components/ui/card";

interface TrendMetric {
  label: string;
  current: number;
  previous: number;
}

function DeltaChip({ label, current, previous }: TrendMetric) {
  const delta = current - previous;
  const sign = delta > 0 ? "+" : "";
  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-mono text-lg font-semibold tabular-nums">
        {current}
        {delta !== 0 && <span className="ml-1 text-xs font-normal text-muted-foreground">({sign}{delta} vs last week)</span>}
      </p>
    </div>
  );
}

export function TrendsStrip({
  trends,
  daysSinceApplication,
}: {
  trends: { applicationsThisWeek: number; applicationsLastWeek: number; repliesThisWeek: number; repliesLastWeek: number; newJobsThisWeek: number; newJobsLastWeek: number };
  daysSinceApplication: number | null;
}) {
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center gap-6 pt-4">
        <DeltaChip label="Applications this week" current={trends.applicationsThisWeek} previous={trends.applicationsLastWeek} />
        <DeltaChip label="Replies this week" current={trends.repliesThisWeek} previous={trends.repliesLastWeek} />
        <DeltaChip label="New jobs tracked" current={trends.newJobsThisWeek} previous={trends.newJobsLastWeek} />
        {daysSinceApplication !== null && (
          <div className="flex flex-col gap-0.5">
            <p className="text-xs text-muted-foreground">Last application</p>
            <p className="font-mono text-lg font-semibold tabular-nums">
              {daysSinceApplication === 0 ? "Today" : `${daysSinceApplication}d ago`}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
