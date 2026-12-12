import { CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ListItem } from "@/components/ui/list-item";
import { EmptyState } from "@/components/ui/empty-state";
import type { AttentionItem } from "@/lib/dashboard/summary";

export function NeedsAttention({ items }: { items: AttentionItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Needs you today</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <EmptyState icon={CheckCircle2} title="Nothing urgent" description="No interviews, overdue follow-ups, or priority emails right now." />
        ) : (
          items.map((item) => (
            <ListItem
              key={item.id}
              href={item.href}
              title={item.title}
              meta={item.meta}
              trailing={item.badge && <Badge variant={item.badge.variant}>{item.badge.label}</Badge>}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}
