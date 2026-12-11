"use client";

import { useState, useEffect } from "react";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

const STATUSES = ["New", "Interested", "Applied", "Interviewing", "Offer", "Rejected", "Skipped"];

export function StatusControl({ jobId, initialStatus }: { jobId: string; initialStatus: string }) {
  const [status, setStatus] = useState(initialStatus);
  const [saving, setSaving] = useState(false);

  // Picks up a status change made elsewhere on the page (e.g. auto-"Applied" on cover-letter
  // approval), which arrives via a server re-render (router.refresh()) rather than our own state.
  useEffect(() => setStatus(initialStatus), [initialStatus]);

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
      <Label htmlFor="job-status" className="text-xs text-muted-foreground">
        Status
      </Label>
      <Select id="job-status" className="w-40" value={status} onChange={(e) => update(e.target.value)}>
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
