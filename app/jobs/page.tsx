import { Briefcase } from "lucide-react";
import { JobsPageClient } from "@/components/jobs/jobs-page-client";
import { PageHeader } from "@/components/ui/page-header";

export const dynamic = "force-dynamic";

export default function JobsPage() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader icon={Briefcase} title="Jobs" />
      <JobsPageClient />
    </div>
  );
}
