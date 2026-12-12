"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { animate } from "animejs";
import { Menu, X, Sparkles, Search, Keyboard } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { NAV_GROUPS, activeHrefFor } from "@/lib/nav/links";
import { useCommandPalette } from "@/components/nav/command-palette";
import { useShortcutsHelp } from "@/components/nav/shortcuts-help";

export function Sidebar({ appName }: { appName: string }) {
  const pathname = usePathname();
  const { open: openPalette } = useCommandPalette();
  const { open: openShortcuts } = useShortcutsHelp();
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef(new Map<string, HTMLAnchorElement>());
  const hasPositioned = useRef(false);

  useEffect(() => {
    const nav = navRef.current;
    const highlight = highlightRef.current;
    const activeHref = activeHrefFor(pathname);
    const el = activeHref ? linkRefs.current.get(activeHref) : undefined;
    if (!nav || !highlight || !el) return;

    const top = el.offsetTop;
    const height = el.offsetHeight;

    if (!hasPositioned.current) {
      highlight.style.top = `${top}px`;
      highlight.style.height = `${height}px`;
      highlight.style.opacity = "1";
      hasPositioned.current = true;
      return;
    }
    animate(highlight, { top, height, duration: 350, ease: "outQuad" });
  }, [pathname]);

  const nav = (
    <nav ref={navRef} className="relative flex flex-1 flex-col gap-1 overflow-y-auto scrollbar-thin">
      <div
        ref={highlightRef}
        className="absolute left-0 w-full rounded-md border-l-2 border-primary bg-primary/10 opacity-0"
        style={{ transitionProperty: "none" }}
      />
      {NAV_GROUPS.map((group, i) => (
        <div key={group.label ?? `group-${i}`} className={cn("flex flex-col gap-1", i > 0 && "mt-3 border-t border-border pt-3")}>
          {group.label && (
            <p className="px-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground/70">{group.label}</p>
          )}
          {group.links.map(({ href, label, icon: Icon }) => {
            const active = activeHrefFor(pathname) === href;
            return (
              <Link
                key={href}
                href={href}
                ref={(node) => {
                  if (node) linkRefs.current.set(href, node);
                  else linkRefs.current.delete(href);
                }}
                onClick={() => setOpen(false)}
                className={cn(
                  "relative z-10 flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
                  active ? "font-medium text-primary" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-card px-4 py-3 md:hidden">
        <div className="flex items-center gap-2 text-base font-semibold">
          <Sparkles className="h-4 w-4 text-primary" />
          {appName}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Search"
            onClick={openPalette}
            className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <Search className="h-5 w-5" />
          </button>
          <ThemeToggle />
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
            className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden" onClick={() => setOpen(false)} aria-hidden />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 -translate-x-full flex-col border-r border-border bg-card px-3 py-4 transition-transform duration-200 md:static md:h-screen md:w-56 md:translate-x-0",
          open && "translate-x-0"
        )}
      >
        <div className="mb-4 hidden items-center gap-2 px-2 text-lg font-semibold md:flex">
          <Sparkles className="h-5 w-5 text-primary" />
          {appName}
        </div>
        <button
          type="button"
          onClick={openPalette}
          className="mb-4 hidden items-center justify-between gap-2 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground md:flex"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            Search
          </span>
          <kbd className="rounded border border-border px-1 py-0.5 text-[10px]">⌘K</kbd>
        </button>
        {nav}
        <button
          type="button"
          onClick={openShortcuts}
          className="mt-2 hidden items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground md:flex"
        >
          <span className="flex items-center gap-2">
            <Keyboard className="h-3.5 w-3.5" />
            Keyboard shortcuts
          </span>
          <kbd className="rounded border border-border px-1 py-0.5 text-[10px]">?</kbd>
        </button>
        <div className="mt-2 flex items-center justify-between gap-2 px-2">
          <p className="text-xs text-muted-foreground">Mock mode runs everything locally.</p>
          <div className="hidden md:block">
            <ThemeToggle />
          </div>
        </div>
      </aside>
    </>
  );
}
