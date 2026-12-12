import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { projects, jobs } from "@/lib/db/schema";
import { getResume } from "@/lib/profile";
import { extractSkills } from "@/lib/jobs/classify";
import { computeSkillGaps, matchProjectsToGaps } from "@/lib/jobs/skillGaps";

export async function GET() {
  const [allProjects, allJobs, resumeText] = await Promise.all([db.select().from(projects), db.select().from(jobs), getResume()]);

  const resumeSkills = new Set(extractSkills(resumeText).map((s) => s.toLowerCase()));
  const gaps = computeSkillGaps(allJobs, resumeSkills);
  const matches = matchProjectsToGaps(
    allProjects.map((p) => ({ id: p.id, languages: p.languages as string[] })),
    gaps
  );

  return NextResponse.json({ matches });
}
