"use client";

import * as React from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function Modal({ open, onClose, title, description, children, footer, className }: ModalProps) {
  const ref = React.useRef<HTMLDialogElement>(null);

  React.useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cn(
        "w-full max-w-md rounded-lg border border-border bg-card p-0 text-card-foreground shadow-lg backdrop:bg-background/80 backdrop:backdrop-blur-sm",
        className
      )}
    >
      {/* Only mount content while open — a closed <dialog> is display:none and
          invisible either way, but leaving its text in the DOM means any
          getByText/substring query elsewhere on the page can collide with it. */}
      {open && (
        <>
          <div className="flex items-start justify-between gap-4 border-b border-border p-4">
            <div>
              <h2 className="text-sm font-semibold">{title}</h2>
              {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
            </div>
            <Button variant="ghost" size="icon" aria-label="Close" onClick={onClose} className="-m-1">
              <X className="h-4 w-4" />
            </Button>
          </div>
          {children && <div className="p-4">{children}</div>}
          {footer && <div className="flex justify-end gap-2 border-t border-border p-4">{footer}</div>}
        </>
      )}
    </dialog>
  );
}
