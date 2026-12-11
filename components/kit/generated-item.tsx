"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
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
}

export function GeneratedItem({ jobId, kind, questionId, question, label, items, factual, allowReuse, tone, soundLikeMe, onChanged }: GeneratedItemProps) {
  const router = useRouter();
  const latest = items[0];
  const [draft, setDraft] = useState(latest?.content ?? "");
  const [copyPrompt, setCopyPrompt] = useState<string | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  async function run(mode: "generate" | "template" | "reuse") {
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
      setStatus(`Generated (${data.item.providerUsed}).`);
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
      setStatus("Saved.");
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
      setStatus("Saved edit as a new version.");
      onChanged();
    }
    setBusy(false);
  }

  async function approve() {
    if (!latest) return;
    const res = await fetch("/api/kit/approve", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: latest.id }),
    });
    const data = await res.json();
    setStatus(
      "Approved" +
        (latest.question ? " and saved to the Answer Bank." : "") +
        (data.jobStatusChanged ? " — job moved to Applied." : "")
    );
    onChanged();
    if (data.jobStatusChanged) router.refresh();
  }

  return (
    <div className="flex flex-col gap-2 rounded-md border border-border p-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{label}</span>
        <div className="flex items-center gap-2">
          {latest && <Badge variant={latest.approved ? "success" : "outline"}>v{latest.version} · {latest.providerUsed}</Badge>}
        </div>
      </div>

      <Textarea rows={kind === "cover_letter" ? 10 : 4} value={draft} onChange={(e) => setDraft(e.target.value)} />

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
          <Button size="sm" onClick={() => run("generate")} disabled={busy}>
            Generate
          </Button>
        )}
        {!factual && (
          <Button size="sm" variant="outline" onClick={() => run("template")} disabled={busy}>
            Use template
          </Button>
        )}
        {allowReuse && (
          <Button size="sm" variant="outline" onClick={() => run("reuse")} disabled={busy}>
            Reuse from Answer Bank
          </Button>
        )}
        {factual && (
          <Button size="sm" variant="outline" onClick={() => run("generate")} disabled={busy}>
            Refresh from profile
          </Button>
        )}
        <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(draft)}>
          Copy
        </Button>
        <Button size="sm" variant="ghost" onClick={saveEdit} disabled={busy || draft === latest?.content}>
          Save edit
        </Button>
        <Button size="sm" variant="ghost" onClick={approve} disabled={!latest}>
          Approve
        </Button>
        {items.length > 1 && (
          <Button size="sm" variant="ghost" onClick={() => setShowHistory((s) => !s)}>
            {showHistory ? "Hide history" : `History (${items.length})`}
          </Button>
        )}
      </div>

      {copyPrompt && (
        <div className="flex flex-col gap-2 rounded-md bg-muted p-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">Prompt to copy</span>
            <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(copyPrompt)}>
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
