"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Briefcase,
  FolderGit2,
  Mail,
  CalendarDays,
  MessagesSquare,
  UserCircle,
  Settings,
  BookMarked,
  BarChart3,
  Vault,
} from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/answers", label: "Answer Bank", icon: BookMarked },
  { href: "/documents", label: "Documents", icon: Vault },
  { href: "/projects", label: "Projects", icon: FolderGit2 },
  { href: "/email", label: "Email", icon: Mail },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/posts", label: "Post studio", icon: MessagesSquare },
  { href: "/profile", label: "Profile", icon: UserCircle },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="flex h-screen w-56 shrink-0 flex-col border-r border-border bg-card px-3 py-4">
      <div className="mb-6 px-2 text-lg font-semibold">Command Center</div>
      <nav className="flex flex-1 flex-col gap-1">
        {links.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname?.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
                active ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="px-2 text-xs text-muted-foreground">Mock mode runs everything locally.</div>
    </aside>
  );
}
