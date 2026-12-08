"use client";

import { useState } from "react";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

const STATUSES = ["New", "Interested", "Applied", "Interviewing", "Offer", "Rejected", "Skipped"];

export function StatusControl({ jobId, initialStatus }: { jobId: string; initialStatus: string }) {
  const [status, setStatus] = useState(initialStatus);
  const [saving, setSaving] = useState(false);

  async function update(next: string) {
    setStatus(next);
    setSaving(true);
    await fetch(`/api/jobs/${jobId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setSaving(false);
  }

  return (
    <div className="flex items-center gap-2">
      <Label className="text-xs text-muted-foreground">Status</Label>
      <Select className="w-40" value={status} onChange={(e) => update(e.target.value)}>
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </Select>
      {saving && <span className="text-xs text-muted-foreground">Saving…</span>}
    </div>
  );
}
