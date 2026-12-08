import { JobsPageClient } from "@/components/jobs/jobs-page-client";

export const dynamic = "force-dynamic";

export default function JobsPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Jobs</h1>
      <JobsPageClient />
    </div>
  );
}
