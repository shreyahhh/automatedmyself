import { ProjectsGrid } from "@/components/projects/projects-grid";

export const dynamic = "force-dynamic";

export default function ProjectsPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Projects</h1>
      <ProjectsGrid />
    </div>
  );
}
