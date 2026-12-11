"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";

export function WeeklyDigest() {
  const { toast } = useToast();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function generate() {
    setBusy(true);
    setStatus("Building…");
    const res = await fetch("/api/digest", { method: "POST" });
    const data = await res.json();
    setSubject(data.subject);
    setBody(data.body);
    setStatus(
      data.error
        ? data.error
        : data.draftCreated
          ? "Saved as a Gmail draft — nothing was sent, review and send it yourself."
          : "Built below (mock mode — not saved to Gmail; turn off mock mode in Settings to save it as a draft)."
    );
    setBusy(false);
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-4">
        <CardTitle>Weekly digest</CardTitle>
        <Button size="sm" onClick={generate} disabled={busy}>
          {busy ? "Building…" : "Generate"}
        </Button>
      </CardHeader>
      {body ? (
        <CardContent className="flex flex-col gap-2">
          <p className="text-xs font-medium text-muted-foreground">Subject: {subject}</p>
          <Textarea rows={8} readOnly value={body} />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                navigator.clipboard.writeText(body);
                toast("Copied digest to clipboard");
              }}
            >
              Copy
            </Button>
            <span className="text-xs text-muted-foreground" aria-live="polite">
              {status}
            </span>
          </div>
        </CardContent>
      ) : (
        <CardContent>
          <p className="text-xs text-muted-foreground">Email yourself a summary of this week&apos;s pipeline.</p>
        </CardContent>
      )}
    </Card>
  );
}
