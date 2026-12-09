"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function WeeklyDigest() {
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
    <Card className="lg:col-span-2">
      <CardHeader className="flex-row items-center justify-between gap-4">
        <CardTitle>Weekly digest (email to yourself)</CardTitle>
        <Button size="sm" onClick={generate} disabled={busy}>
          {busy ? "Building…" : "Generate"}
        </Button>
      </CardHeader>
      {body && (
        <CardContent className="flex flex-col gap-2">
          <p className="text-xs font-medium text-muted-foreground">Subject: {subject}</p>
          <Textarea rows={12} readOnly value={body} />
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(body)}>
              Copy
            </Button>
            <span className="text-xs text-muted-foreground" aria-live="polite">
              {status}
            </span>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
