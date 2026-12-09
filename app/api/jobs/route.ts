import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { jobs, emails } from "@/lib/db/schema";
import { getActiveFilters } from "@/lib/jobs/activeFilters";
import { filterJobs, preferencesToFilterOptions } from "@/lib/jobs/filters";
import { toCsv } from "@/lib/jobs/csv";
import { isFollowUpDue } from "@/lib/jobs/followUp";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const [allRows, allEmails] = await Promise.all([db.select().from(jobs), db.select().from(emails)]);
  const withFollowUp = allRows.map((job) => ({ ...job, needsFollowUp: isFollowUpDue(job, allEmails) }));

  // Unfiltered escape hatch for other modules (Dashboard, Email, Calendar) that need every job
  // regardless of the active Jobs-page filters, e.g. to look up a job already in the pipeline.
  if (searchParams.get("all") === "true") {
    return NextResponse.json({ jobs: withFollowUp, total: withFollowUp.length });
  }

  const prefs = await getActiveFilters();
  const opts = preferencesToFilterOptions(prefs);

  const filtered = filterJobs(withFollowUp, opts).sort((a, b) => b.matchScore - a.matchScore);

  if (searchParams.get("format") === "csv") {
    const csv = toCsv(filtered);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": 'attachment; filename="jobs.csv"',
      },
    });
  }

  return NextResponse.json({ jobs: filtered, filters: prefs, total: withFollowUp.length });
}
