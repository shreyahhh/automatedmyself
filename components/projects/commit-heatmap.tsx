function colorFor(count: number): string {
  if (count === 0) return "bg-muted";
  if (count === 1) return "bg-success/30";
  if (count <= 3) return "bg-success/60";
  return "bg-success";
}

/**
 * Purely decorative sparkline — the one data point worth reading (last commit) is already
 * surfaced as text next to this in ProjectCard, so this is aria-hidden rather than making
 * 90 individual cells keyboard-focusable, which would turn one card into 90 tab stops.
 */
export function CommitHeatmap({ data }: { data: { date: string; count: number }[] }) {
  const byDate = new Map(data.map((d) => [d.date, d.count]));
  const days: { date: string; count: number }[] = [];
  for (let i = 89; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    days.push({ date: key, count: byDate.get(key) ?? 0 });
  }

  return (
    <div className="flex flex-wrap gap-0.5" aria-hidden="true">
      {days.map((d) => (
        <div
          key={d.date}
          title={`${d.date}: ${d.count} commit${d.count === 1 ? "" : "s"}`}
          className={`h-2 w-2 rounded-sm ${colorFor(d.count)}`}
        />
      ))}
    </div>
  );
}
