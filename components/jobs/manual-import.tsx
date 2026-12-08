"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export function ManualImport({ onImported }: { onImported: () => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [copyPrompt, setCopyPrompt] = useState<string | null>(null);
  const [pastedJson, setPastedJson] = useState("");
  const [status, setStatus] = useState("");

  async function submit() {
    setStatus("Importing…");
    const res = await fetch("/api/jobs/manual", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, sourceUrl: sourceUrl || undefined }),
    });
    const data = await res.json();
    if (data.mode === "copy-prompt") {
      setCopyPrompt(data.prompt);
      setStatus("Copy the prompt below, run it in your LLM of choice, then paste the JSON result back.");
    } else if (data.job) {
      setStatus(`Saved: ${data.job.title} at ${data.job.company}`);
      setText("");
      setSourceUrl("");
      setCopyPrompt(null);
      onImported();
    } else {
      setStatus(data.error ?? "Something went wrong.");
    }
  }

  async function finalize() {
    setStatus("Saving…");
    const res = await fetch("/api/jobs/manual", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, sourceUrl: sourceUrl || undefined, pastedJson }),
    });
    const data = await res.json();
    if (data.job) {
      setStatus(`Saved: ${data.job.title} at ${data.job.company}`);
      setText("");
      setSourceUrl("");
      setCopyPrompt(null);
      setPastedJson("");
      onImported();
    } else {
      setStatus(data.error ?? "Couldn't parse that — check it's the JSON the prompt asked for.");
    }
  }

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        Paste a job description
      </Button>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Manual import</CardTitle>
        <CardDescription>Paste a job URL or the raw job description text. Nothing is scraped automatically.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <Label className="text-xs">Source URL (optional)</Label>
          <Input value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://..." />
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs">Job description</Label>
          <Textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={submit} disabled={!text.trim()}>
            Import
          </Button>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </div>

        {copyPrompt && (
          <div className="flex flex-col gap-2 rounded-md border border-border p-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Prompt to copy</Label>
              <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(copyPrompt)}>
                Copy
              </Button>
            </div>
            <Textarea rows={6} readOnly value={copyPrompt} />
            <Label className="text-xs">Paste the JSON result back here</Label>
            <Textarea rows={4} value={pastedJson} onChange={(e) => setPastedJson(e.target.value)} />
            <Button size="sm" onClick={finalize} disabled={!pastedJson.trim()}>
              Save
            </Button>
          </div>
        )}

        <p className="text-xs text-muted-foreground" aria-live="polite">
          {status}
        </p>
      </CardContent>
    </Card>
  );
}
