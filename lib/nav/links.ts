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
  FolderLock,
  type LucideIcon,
} from "lucide-react";

export interface NavLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string | null;
  links: NavLink[];
}

export const NAV_GROUPS: NavGroup[] = [
  { label: null, links: [{ href: "/", label: "Dashboard", icon: LayoutDashboard }] },
  {
    label: "Job search",
    links: [
      { href: "/jobs", label: "Jobs", icon: Briefcase },
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/answers", label: "Answer Bank", icon: BookMarked },
    ],
  },
  {
    label: "Inbox",
    links: [
      { href: "/email", label: "Email", icon: Mail },
      { href: "/calendar", label: "Calendar", icon: CalendarDays },
    ],
  },
  {
    label: "Build",
    links: [
      { href: "/projects", label: "Projects", icon: FolderGit2 },
      { href: "/posts", label: "Post studio", icon: MessagesSquare },
    ],
  },
  {
    label: null,
    links: [
      { href: "/documents", label: "Documents", icon: FolderLock },
      { href: "/profile", label: "Profile", icon: UserCircle },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export const NAV_LINKS: NavLink[] = NAV_GROUPS.flatMap((g) => g.links);

export function activeHrefFor(pathname: string | null): string | undefined {
  return NAV_LINKS.find((l) => (l.href === "/" ? pathname === "/" : pathname?.startsWith(l.href)))?.href;
}
