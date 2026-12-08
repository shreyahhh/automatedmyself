"use client";

import { useState } from "react";
import { JobsTable } from "@/components/jobs/jobs-table";
import { ManualImport } from "@/components/jobs/manual-import";

export function JobsPageClient() {
  const [version, setVersion] = useState(0);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <ManualImport onImported={() => setVersion((v) => v + 1)} />
      </div>
      <JobsTable key={version} />
    </div>
  );
}
