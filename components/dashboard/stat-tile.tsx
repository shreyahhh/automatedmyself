import Link from "next/link";
import { Card } from "@/components/ui/card";

export function StatTile({ label, value, href }: { label: string; value: number | string; href: string }) {
  return (
    <Link href={href}>
      <Card className="px-4 py-3 transition-colors hover:border-primary/40">
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </Card>
    </Link>
  );
}
