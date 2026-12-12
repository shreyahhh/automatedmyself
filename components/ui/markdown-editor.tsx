"use client";

import * as React from "react";
import { marked } from "marked";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface MarkdownEditorProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  ariaLabel: string;
  ariaDescribedBy?: string;
}

export function MarkdownEditor({ id, value, onChange, rows = 20, ariaLabel, ariaDescribedBy }: MarkdownEditorProps) {
  const [mode, setMode] = React.useState<"write" | "preview">("write");
  const html = React.useMemo(() => (mode === "preview" ? (marked.parse(value) as string) : ""), [mode, value]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex w-fit items-center gap-1 rounded-lg bg-muted p-1 text-xs">
        {(["write", "preview"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={cn(
              "rounded-md px-2.5 py-1 font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              mode === m ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {m}
          </button>
        ))}
      </div>

      {mode === "write" ? (
        <Textarea
          id={id}
          aria-label={ariaLabel}
          aria-describedby={ariaDescribedBy}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <div
          className="markdown-preview min-h-[80px] rounded-md border border-border bg-background px-3 py-2 shadow-sm"
          style={{ minHeight: `${rows * 1.4}rem` }}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}
    </div>
  );
}
