function colorFor(count: number): string {
  if (count === 0) return "bg-muted";
  if (count === 1) return "bg-emerald-300 dark:bg-emerald-800";
  if (count <= 3) return "bg-emerald-500 dark:bg-emerald-600";
  return "bg-emerald-700 dark:bg-emerald-400";
}

export function CommitHeatmap({ data }: { data: { date: string; count: number }[] }) {
  const byDate = new Map(data.map((d) => [d.date, d.count]));
  const days: { date: string; count: number }[] = [];
  for (let i = 89; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    days.push({ date: key, count: byDate.get(key) ?? 0 });
  }

  return (
    <div className="flex flex-wrap gap-0.5" aria-label="90-day commit heatmap">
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
