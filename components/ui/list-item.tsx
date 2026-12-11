import Link from "next/link";
import { cn } from "@/lib/utils";

interface ListItemProps {
  title: React.ReactNode;
  href?: string;
  meta?: React.ReactNode;
  trailing?: React.ReactNode;
  className?: string;
}

export function ListItem({ title, href, meta, trailing, className }: ListItemProps) {
  const titleEl = href ? (
    <Link href={href} className="font-medium hover:underline">
      {title}
    </Link>
  ) : (
    <span className="font-medium">{title}</span>
  );

  return (
    <div className={cn("flex items-center justify-between gap-3 border-b border-border py-2 text-sm last:border-0", className)}>
      <div className="min-w-0">
        {titleEl}
        {meta && <div className="text-xs text-muted-foreground">{meta}</div>}
      </div>
      {trailing && <div className="flex shrink-0 items-center gap-2">{trailing}</div>}
    </div>
  );
}
