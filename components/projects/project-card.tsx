"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { CommitHeatmap } from "@/components/projects/commit-heatmap";
import { relativeTime } from "@/lib/time";
import type { projects as projectsTable } from "@/lib/db/schema";
import type { ProjectGapMatch } from "@/lib/jobs/skillGaps";

type ProjectRow = typeof projectsTable.$inferSelect;

const ACTIVITY_VARIANT: Record<string, "success" | "warning" | "outline" | "secondary"> = {
  Active: "success",
  Slowing: "warning",
  Dormant: "outline",
  Archived: "secondary",
};

export function ProjectCard({ project, gapMatch, onChanged }: { project: ProjectRow; gapMatch?: ProjectGapMatch; onChanged: () => void }) {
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
        <p className="rounded-md border border-border bg-accent/40 p-2 text-sm">
          <span className="font-medium text-accent-foreground">Next: </span>
          {project.nextSuggestion}
        </p>

        {gapMatch && gapMatch.matchedSkills.length > 0 && (
          <p className="rounded-md border border-primary/30 bg-primary/5 p-2 text-sm">
            <span className="font-medium text-primary">Skill match: </span>
            {gapMatch.matchedSkills.length === 1
              ? `${gapMatch.matchedSkills[0]!.count} tracked job(s) want ${gapMatch.matchedSkills[0]!.skill} — your resume doesn't mention it, but this project does.`
              : `Demonstrates ${gapMatch.matchedSkills.map((s) => s.skill).join(", ")} — skills your tracked jobs want that your resume doesn't mention.`}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>Last commit {relativeTime(project.lastCommitAt)}</span>
          <span>{project.completionPct}% complete</span>
          <span>
            {project.openIssues} issues · {project.openPRs} PRs
          </span>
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

        <div className="flex items-center gap-2 border-t border-border pt-2">
          <Label htmlFor={`override-${project.id}`} className="text-xs text-muted-foreground">
            Override:
          </Label>
          <Select id={`override-${project.id}`} className="h-7 w-32 text-xs" value={manualStatus} onChange={(e) => update(e.target.value)}>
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
