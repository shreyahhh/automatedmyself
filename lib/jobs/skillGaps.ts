export interface SkillGapJobInput {
  requiredSkills: string[];
}

export interface SkillGap {
  skill: string;
  count: number;
  pctOfJobs: number; // 0–1
}

/**
 * How often each skill you don't have (per your resume) shows up across every job you've seen —
 * a running "what to actually learn next" signal, aggregated from real postings rather than a
 * generic list. Deterministic, no LLM: same skill keyword matching already used for match scoring.
 */
export function computeSkillGaps(jobsList: SkillGapJobInput[], resumeSkills: Set<string>): SkillGap[] {
  const counts = new Map<string, number>();
  const displayNames = new Map<string, string>();

  for (const job of jobsList) {
    for (const skill of job.requiredSkills) {
      const key = skill.toLowerCase();
      if (resumeSkills.has(key)) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
      if (!displayNames.has(key)) displayNames.set(key, skill);
    }
  }

  return Array.from(counts.entries())
    .map(([key, count]) => ({
      skill: displayNames.get(key) ?? key,
      count,
      pctOfJobs: jobsList.length > 0 ? count / jobsList.length : 0,
    }))
    .sort((a, b) => b.count - a.count);
}

export interface ProjectGapMatch {
  projectId: string;
  matchedSkills: SkillGap[];
}

/**
 * Cross-references skill gaps (skills your tracked jobs want that your *resume text* doesn't
 * mention) against your GitHub projects' detected languages — a project can demonstrate a skill
 * your resume isn't capturing. Surfaced on the Projects page as "this project is evidence for a
 * skill the market wants, consider calling it out." Sorted by total gap demand so the most
 * valuable project to highlight comes first; projects with no matching gap skill are omitted.
 */
export function matchProjectsToGaps(projectsList: { id: string; languages: string[] }[], gaps: SkillGap[]): ProjectGapMatch[] {
  const gapByLowerSkill = new Map(gaps.map((g) => [g.skill.toLowerCase(), g]));

  return projectsList
    .map((p) => ({
      projectId: p.id,
      matchedSkills: p.languages
        .map((lang) => gapByLowerSkill.get(lang.toLowerCase()))
        .filter((g): g is SkillGap => g !== undefined),
    }))
    .filter((m) => m.matchedSkills.length > 0)
    .sort(
      (a, b) =>
        b.matchedSkills.reduce((sum, g) => sum + g.count, 0) - a.matchedSkills.reduce((sum, g) => sum + g.count, 0)
    );
}
