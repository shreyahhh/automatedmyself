"use client";

import { useEffect, useState, useCallback } from "react";
import { FolderGit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ProjectCard } from "@/components/projects/project-card";
import type { projects as projectsTable } from "@/lib/db/schema";

type ProjectRow = typeof projectsTable.$inferSelect;

export function ProjectsGrid() {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/projects");
    const data = await res.json();
    setProjects(data.projects);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function refresh() {
    setRefreshing(true);
    const res = await fetch("/api/projects/refresh", { method: "POST" });
    const result = await res.json();
    setMsg(`Processed ${result.processed} repo(s).` + (result.sourceErrors?.length ? ` ${result.sourceErrors.length} error(s).` : ""));
    setRefreshing(false);
    await load();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Button onClick={refresh} disabled={refreshing}>
          {refreshing ? "Refreshing…" : "Refresh from GitHub"}
        </Button>
        <span className="text-xs text-muted-foreground">{msg}</span>
      </div>
      {projects.length === 0 && (
        <EmptyState icon={FolderGit2} title="No projects yet" description="Click refresh to pull in your active GitHub repos." />
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <ProjectCard key={p.id} project={p} onChanged={load} />
        ))}
      </div>
    </div>
  );
}
