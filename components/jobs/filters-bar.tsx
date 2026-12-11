"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { JobPreferences } from "@/lib/profile";

function csv(list: string[]): string {
  return list.join(", ");
}
function parseCsv(value: string): string[] {
  return value.split(",").map((s) => s.trim()).filter(Boolean);
}

const POSTED_OPTIONS = [
  { label: "Last 24 hours", value: 24 },
  { label: "Last 3 days", value: 72 },
  { label: "Last 7 days", value: 168 },
  { label: "Any time", value: -1 },
];

export function FiltersBar({ initial, onChange }: { initial: JobPreferences; onChange: () => void }) {
  const [prefs, setPrefs] = useState(initial);
  const [open, setOpen] = useState(false);

  async function save(partial: Partial<JobPreferences>) {
    const next = { ...prefs, ...partial };
    setPrefs(next);
    await fetch("/api/jobs/filters", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(partial),
    });
    onChange();
  }

  async function reset() {
    const res = await fetch("/api/jobs/filters", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reset: true }),
    });
    const { filters } = await res.json();
    setPrefs(filters);
    onChange();
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <Label htmlFor="f-posted" className="text-xs text-muted-foreground">
            Posted within
          </Label>
          <Select
            id="f-posted"
            className="w-40"
            value={prefs.posted_within_hours}
            onChange={(e) => save({ posted_within_hours: Number(e.target.value) })}
          >
            {POSTED_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="f-salary-min" className="text-xs text-muted-foreground">
            Salary (INR LPA)
          </Label>
          <div className="flex items-center gap-1">
            <Input
              id="f-salary-min"
              type="number"
              placeholder="Min"
              className="w-20"
              defaultValue={prefs.salary_lpa.min ?? ""}
              onBlur={(e) =>
                save({ salary_lpa: { ...prefs.salary_lpa, min: e.target.value ? Number(e.target.value) : null } })
              }
            />
            <span className="text-muted-foreground">–</span>
            <Input
              aria-label="Salary max (INR LPA)"
              type="number"
              placeholder="Max"
              className="w-20"
              defaultValue={prefs.salary_lpa.max ?? ""}
              onBlur={(e) =>
                save({ salary_lpa: { ...prefs.salary_lpa, max: e.target.value ? Number(e.target.value) : null } })
              }
            />
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => setOpen((o) => !o)}>
          {open ? "Hide more filters" : "More filters"}
        </Button>
        <Button variant="ghost" size="sm" onClick={reset}>
          Reset to defaults
        </Button>
      </div>

      {open && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <div className="flex flex-col gap-1">
            <Label htmlFor="f-roles" className="text-xs text-muted-foreground">
              Roles (comma separated)
            </Label>
            <Input id="f-roles" defaultValue={csv(prefs.roles)} onBlur={(e) => save({ roles: parseCsv(e.target.value) })} />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="f-exclude" className="text-xs text-muted-foreground">
              Exclude keywords
            </Label>
            <Input
              id="f-exclude"
              defaultValue={csv(prefs.exclude_keywords)}
              onBlur={(e) => save({ exclude_keywords: parseCsv(e.target.value) })}
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="f-locations" className="text-xs text-muted-foreground">
              Locations
            </Label>
            <Input id="f-locations" defaultValue={csv(prefs.locations)} onBlur={(e) => save({ locations: parseCsv(e.target.value) })} />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="f-modes" className="text-xs text-muted-foreground">
              Work modes
            </Label>
            <Input id="f-modes" defaultValue={csv(prefs.work_modes)} onBlur={(e) => save({ work_modes: parseCsv(e.target.value) })} />
          </div>
          <div className="col-span-2 flex flex-col gap-1 md:col-span-3">
            <Label htmlFor="f-blocked" className="text-xs text-muted-foreground">
              Blocked companies
            </Label>
            <Input
              id="f-blocked"
              defaultValue={csv(prefs.companies_block)}
              onBlur={(e) => save({ companies_block: parseCsv(e.target.value) })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
