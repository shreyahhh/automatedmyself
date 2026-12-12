"use client";

import * as React from "react";
import { Modal } from "@/components/ui/modal";
import { SHORTCUTS } from "@/lib/nav/shortcuts";

interface ShortcutsHelpContextValue {
  open: () => void;
}

const ShortcutsHelpContext = React.createContext<ShortcutsHelpContextValue | null>(null);

export function useShortcutsHelp(): ShortcutsHelpContextValue {
  const ctx = React.useContext(ShortcutsHelpContext);
  if (!ctx) throw new Error("useShortcutsHelp must be used within a ShortcutsHelpProvider");
  return ctx;
}

export function ShortcutsHelpProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "?" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target;
      if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      e.preventDefault();
      setOpen(true);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <ShortcutsHelpContext.Provider value={{ open: () => setOpen(true) }}>
      {children}
      <Modal open={open} onClose={() => setOpen(false)} title="Keyboard shortcuts" className="max-w-md">
        <ul className="flex flex-col gap-2">
          {SHORTCUTS.map((s) => (
            <li key={`${s.keys}-${s.scope}`} className="flex items-center justify-between gap-4 text-sm">
              <div>
                <p>{s.description}</p>
                <p className="text-xs text-muted-foreground">{s.scope}</p>
              </div>
              <kbd className="shrink-0 rounded border border-border px-1.5 py-0.5 text-xs">{s.keys}</kbd>
            </li>
          ))}
        </ul>
      </Modal>
    </ShortcutsHelpContext.Provider>
  );
}
