import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { jobs } from "@/lib/db/schema";
import { getActiveFilters } from "@/lib/jobs/activeFilters";
import { filterJobs, preferencesToFilterOptions } from "@/lib/jobs/filters";
import { toCsv } from "@/lib/jobs/csv";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const allRows = await db.select().from(jobs);

  // Unfiltered escape hatch for other modules (Dashboard, Email, Calendar) that need every job
  // regardless of the active Jobs-page filters, e.g. to look up a job already in the pipeline.
  if (searchParams.get("all") === "true") {
    return NextResponse.json({ jobs: allRows, total: allRows.length });
  }

  const prefs = await getActiveFilters();
  const opts = preferencesToFilterOptions(prefs);

  const filtered = filterJobs(allRows, opts).sort((a, b) => b.matchScore - a.matchScore);

  if (searchParams.get("format") === "csv") {
    const csv = toCsv(filtered);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": 'attachment; filename="jobs.csv"',
      },
    });
  }

  return NextResponse.json({ jobs: filtered, filters: prefs, total: allRows.length });
}
