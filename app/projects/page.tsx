import { FolderGit2 } from "lucide-react";
import { ProjectsGrid } from "@/components/projects/projects-grid";
import { PageHeader } from "@/components/ui/page-header";

export const dynamic = "force-dynamic";

export default function ProjectsPage() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader icon={FolderGit2} title="Projects" />
      <ProjectsGrid />
    </div>
  );
}
