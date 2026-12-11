export interface FunnelStage {
  status: string;
  count: number;
}

/** Single-series magnitude-by-stage bar chart — no legend needed (one color, title says what's plotted). */
export function FunnelChart({ stages }: { stages: FunnelStage[] }) {
  const max = Math.max(1, ...stages.map((s) => s.count));

  return (
    <div className="flex flex-col gap-3">
      {stages.map((s) => {
        const pct = s.count === 0 ? 0 : Math.max((s.count / max) * 100, 2);
        const labelFitsInside = pct > 15;
        return (
          <div key={s.status} className="flex items-center gap-3" title={`${s.status}: ${s.count}`}>
            <span className="w-24 shrink-0 text-xs text-muted-foreground">{s.status}</span>
            <div className="h-5 flex-1 overflow-hidden rounded-sm bg-muted">
              {pct > 0 && (
                <div className="flex h-full items-center justify-end bg-primary px-1.5" style={{ width: `${pct}%` }}>
                  {labelFitsInside && (
                    <span className="text-[11px] font-medium tabular-nums text-primary-foreground">{s.count}</span>
                  )}
                </div>
              )}
            </div>
            {!labelFitsInside && <span className="w-6 shrink-0 text-right text-xs tabular-nums text-foreground">{s.count}</span>}
          </div>
        );
      })}
    </div>
  );
}
