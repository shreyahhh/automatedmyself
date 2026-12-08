"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { CommitHeatmap } from "@/components/projects/commit-heatmap";
import { relativeTime } from "@/lib/time";
import type { projects as projectsTable } from "@/lib/db/schema";

type ProjectRow = typeof projectsTable.$inferSelect;

const ACTIVITY_VARIANT: Record<string, "success" | "warning" | "outline" | "secondary"> = {
  Active: "success",
  Slowing: "warning",
  Dormant: "outline",
  Archived: "secondary",
};

export function ProjectCard({ project, onChanged }: { project: ProjectRow; onChanged: () => void }) {
  const [manualStatus, setManualStatus] = useState(project.manualStatus ?? "");

  async function update(value: string) {
    setManualStatus(value);
    await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ manualStatus: value || null }),
    });
    onChanged();
  }

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>{project.name}</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">{project.description}</p>
        </div>
        <Badge variant={manualStatus ? "secondary" : ACTIVITY_VARIANT[project.activityStatus] ?? "outline"}>
          {manualStatus || project.activityStatus}
          {manualStatus ? " (manual)" : ""}
        </Badge>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Last commit: {relativeTime(project.lastCommitAt)}</span>
          <span>Completion: {project.completionPct}%</span>
        </div>

        <CommitHeatmap data={project.commitHeatmap as { date: string; count: number }[]} />

        <div className="flex flex-wrap gap-1">
          {(project.languages as string[]).map((lang) => (
            <Badge key={lang} variant="outline">
              {lang}
            </Badge>
          ))}
        </div>

        <ul className="list-inside list-disc text-xs text-muted-foreground">
          {(project.completionReasoning as string[]).map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>

        <p className="text-xs">
          <span className="font-medium">Next: </span>
          {project.nextSuggestion}
        </p>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-muted-foreground">{project.openIssues} open issues · {project.openPRs} open PRs</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Override:</span>
          <Select className="h-7 w-32 text-xs" value={manualStatus} onChange={(e) => update(e.target.value)}>
            <option value="">— none —</option>
            <option value="Active">Active</option>
            <option value="Paused">Paused</option>
            <option value="Complete">Complete</option>
          </Select>
          {project.deployUrl && (
            <a href={project.deployUrl} target="_blank" rel="noreferrer" className="ml-auto text-primary hover:underline">
              Live ↗
            </a>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
