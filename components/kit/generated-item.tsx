"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useHotkeys } from "@/lib/hooks/use-hotkeys";
import type { generatedContent } from "@/lib/db/schema";

type ContentRow = typeof generatedContent.$inferSelect & { referencedBullets?: string[] };

export interface GeneratedItemProps {
  jobId: string;
  kind: "cover_letter" | "cold_email" | "answer" | "custom_qa";
  questionId?: string;
  question?: string;
  label: string;
  items: ContentRow[]; // all versions for this kind+question, newest first
  factual?: boolean;
  allowReuse?: boolean;
  tone: "concise" | "warm" | "formal";
  soundLikeMe?: boolean;
  onChanged: () => void;
  /** Only safe when exactly one GeneratedItem is visible for this kind (cover letter, cold email) — on tabs with several (Screening answers, Custom Q&A) a bare keypress would have no unambiguous target. */
  enableHotkeys?: boolean;
}

export function GeneratedItem({
  jobId,
  kind,
  questionId,
  question,
  label,
  items,
  factual,
  allowReuse,
  tone,
  soundLikeMe,
  onChanged,
  enableHotkeys,
}: GeneratedItemProps) {
  const router = useRouter();
  const { toast } = useToast();
  const latest = items[0];
  const [draft, setDraft] = useState(latest?.content ?? "");
  const [copyPrompt, setCopyPrompt] = useState<string | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [confirmMode, setConfirmMode] = useState<"generate" | "template" | "reuse" | null>(null);

  // `items` loads asynchronously (empty on first render), so the useState initializer above
  // can miss the real latest content. Re-sync whenever a *different* version becomes latest —
  // but only then, so this never clobbers in-progress edits to the version already shown.
  useEffect(() => {
    setDraft(latest?.content ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latest?.id]);

  const hasUnsavedEdits = Boolean(latest) && draft !== latest?.content;
  const primaryAction: "generate" | "approve" | null = !latest ? "generate" : !latest.approved ? "approve" : null;

  function requestRun(mode: "generate" | "template" | "reuse") {
    if (hasUnsavedEdits) {
      setConfirmMode(mode);
    } else {
      run(mode);
    }
  }

  async function run(mode: "generate" | "template" | "reuse") {
    setConfirmMode(null);
    setBusy(true);
    setStatus("Working…");
    const res = await fetch("/api/kit/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobId,
        kind,
        tone,
        questionId,
        question,
        mode: mode === "generate" ? undefined : mode,
        soundLikeMe: mode === "generate" ? soundLikeMe : undefined,
      }),
    });
    const data = await res.json();
    if (data.mode === "copy-prompt") {
      setCopyPrompt(data.prompt);
      setStatus("Copy the prompt, run it elsewhere, then paste the result back.");
    } else if (data.item) {
      setDraft(data.item.content);
      setCopyPrompt(null);
      setStatus("");
      toast(`Generated a new draft (${data.item.providerUsed})`);
      onChanged();
    } else {
      setStatus(data.error ?? "Something went wrong.");
    }
    setBusy(false);
  }

  async function finalizePaste() {
    setBusy(true);
    const res = await fetch("/api/kit/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId, kind, tone, questionId, question, pastedText }),
    });
    const data = await res.json();
    if (data.item) {
      setDraft(data.item.content);
      setCopyPrompt(null);
      setPastedText("");
      setStatus("");
      toast("Saved");
      onChanged();
    }
    setBusy(false);
  }

  async function saveEdit() {
    setBusy(true);
    const res = await fetch("/api/kit/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId, kind, tone, questionId, question, pastedText: draft }),
    });
    const data = await res.json();
    if (data.item) {
      toast("Saved edit as a new version");
      onChanged();
    }
    setBusy(false);
  }

  function copy() {
    navigator.clipboard.writeText(draft);
    toast("Copied to clipboard");
  }

  async function approve() {
    if (!latest) return;
    const res = await fetch("/api/kit/approve", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: latest.id }),
    });
    const data = await res.json();
    toast(
      "Approved" +
        (latest.question ? " and saved to the Answer Bank" : "") +
        (data.jobStatusChanged ? " — job moved to Applied" : "")
    );
    onChanged();
    if (data.jobStatusChanged) router.refresh();
  }

  useHotkeys(
    {
      g: () => !factual && requestRun("generate"),
      c: copy,
      a: approve,
    },
    enableHotkeys && !busy
  );

  return (
    <div
      className={`flex flex-col gap-2 rounded-md border-l-2 border border-border p-3 ${latest?.approved ? "border-l-success" : "border-l-muted-foreground/30"}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{label}</span>
        <div className="flex items-center gap-2">
          {latest && (
            <Badge variant={latest.approved ? "success" : "outline"}>
              {latest.approved ? "Approved" : "Draft"} · v{latest.version}
            </Badge>
          )}
        </div>
      </div>

      <Textarea
        className="max-w-2xl"
        rows={kind === "cover_letter" ? 10 : 4}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
      />

      {kind === "cover_letter" && latest && (
        <div className="rounded-md bg-muted p-2 text-xs">
          <p className="font-medium">Resume bullets this draft seems to reference</p>
          {latest.referencedBullets && latest.referencedBullets.length > 0 ? (
            <ul className="mt-1 list-disc pl-4 text-muted-foreground">
              {latest.referencedBullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-muted-foreground">
              None detected — if this draft cites a specific project, number or claim, double-check it&apos;s actually in your resume.
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {!factual && (
          <Button size="sm" variant={primaryAction === "generate" ? "default" : "outline"} onClick={() => requestRun("generate")} disabled={busy}>
            Generate
          </Button>
        )}
        {!factual && (
          <Button size="sm" variant="outline" onClick={() => requestRun("template")} disabled={busy}>
            Use template
          </Button>
        )}
        {allowReuse && (
          <Button size="sm" variant="outline" onClick={() => requestRun("reuse")} disabled={busy}>
            Reuse from Answer Bank
          </Button>
        )}
        {factual && (
          <Button size="sm" variant={primaryAction === "generate" ? "default" : "outline"} onClick={() => requestRun("generate")} disabled={busy}>
            Refresh from profile
          </Button>
        )}
        {enableHotkeys && !factual && (
          <kbd className="hidden rounded border border-border px-1 py-0.5 text-[10px] text-muted-foreground sm:inline">g</kbd>
        )}
        <Button size="sm" variant="ghost" onClick={copy}>
          Copy
        </Button>
        {enableHotkeys && <kbd className="hidden rounded border border-border px-1 py-0.5 text-[10px] text-muted-foreground sm:inline">c</kbd>}
        <Button size="sm" variant="ghost" onClick={saveEdit} disabled={busy || draft === latest?.content}>
          Save edit
        </Button>
        <Button size="sm" variant={primaryAction === "approve" ? "default" : "ghost"} onClick={approve} disabled={!latest}>
          Approve
        </Button>
        {enableHotkeys && <kbd className="hidden rounded border border-border px-1 py-0.5 text-[10px] text-muted-foreground sm:inline">a</kbd>}
        {items.length > 1 && (
          <Button size="sm" variant="ghost" onClick={() => setShowHistory((s) => !s)}>
            {showHistory ? "Hide history" : `History (${items.length})`}
          </Button>
        )}
      </div>

      <Modal
        open={confirmMode !== null}
        onClose={() => setConfirmMode(null)}
        title="Discard unsaved edits?"
        description="You've edited this draft without saving. Generating a new one will replace what's in the box now — this can't be undone."
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setConfirmMode(null)}>
              Cancel
            </Button>
            <Button size="sm" variant="destructive" onClick={() => confirmMode && run(confirmMode)}>
              Generate anyway
            </Button>
          </>
        }
      />

      {copyPrompt && (
        <div className="flex flex-col gap-2 rounded-md bg-muted p-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">Prompt to copy</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                navigator.clipboard.writeText(copyPrompt);
                toast("Copied prompt to clipboard");
              }}
            >
              Copy prompt
            </Button>
          </div>
          <Textarea rows={5} readOnly value={copyPrompt} />
          <Textarea rows={3} placeholder="Paste the result here" value={pastedText} onChange={(e) => setPastedText(e.target.value)} />
          <Button size="sm" onClick={finalizePaste} disabled={!pastedText.trim()}>
            Save pasted result
          </Button>
        </div>
      )}

      {showHistory && (
        <div className="flex flex-col gap-1 border-t border-border pt-2">
          {items.map((v) => (
            <div key={v.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate text-muted-foreground">
                v{v.version} ({v.providerUsed}){v.approved ? " · approved" : ""}: {v.content.slice(0, 60)}…
              </span>
              <Button size="sm" variant="ghost" onClick={() => setDraft(v.content)}>
                Use this
              </Button>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
