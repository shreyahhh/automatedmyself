export interface JobDecision {
  status: string;
  requiredSkills: string[];
  company: string;
}

export interface PreferenceSignals {
  skillNet: Map<string, number>;
  companyNet: Map<string, number>;
}

// "New" carries no signal (not decided yet). "Rejected" also carries none — that's an outcome
// the employer imposed, not a reflection of whether you actually wanted the job, so it shouldn't
// teach the scorer to avoid similar roles. Only your own choices (pursuing vs. skipping) count.
const POSITIVE_STATUSES = new Set(["Interested", "Applied", "Interviewing", "Offer"]);
const NEGATIVE_STATUSES = new Set(["Skipped"]);

/** Net +1/-1 per skill and per company, from every job you've actually made a call on. */
export function aggregatePreferenceSignals(decidedJobs: JobDecision[]): PreferenceSignals {
  const skillNet = new Map<string, number>();
  const companyNet = new Map<string, number>();

  for (const job of decidedJobs) {
    const weight = POSITIVE_STATUSES.has(job.status) ? 1 : NEGATIVE_STATUSES.has(job.status) ? -1 : 0;
    if (weight === 0) continue;

    for (const skill of job.requiredSkills) {
      const key = skill.toLowerCase();
      skillNet.set(key, (skillNet.get(key) ?? 0) + weight);
    }
    const companyKey = job.company.toLowerCase();
    companyNet.set(companyKey, (companyNet.get(companyKey) ?? 0) + weight);
  }

  return { skillNet, companyNet };
}

export interface PersonalizationResult {
  adjustment: number; // added to the base match score; can be negative
  positiveReasons: string[];
  negativeReasons: string[];
}

const PER_SKILL_POINTS = 3;
const MAX_SKILL_ADJUSTMENT = 12;
const PER_COMPANY_POINTS = 4;
const MAX_COMPANY_ADJUSTMENT = 8;

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/** How much to nudge one job's score given everything you've decided on so far. */
export function personalizationFor(
  job: { requiredSkills: string[]; company: string },
  signals: PreferenceSignals
): PersonalizationResult {
  const positiveSkills: string[] = [];
  const negativeSkills: string[] = [];
  let skillNetSum = 0;

  for (const skill of job.requiredSkills) {
    const net = signals.skillNet.get(skill.toLowerCase());
    if (!net) continue;
    skillNetSum += net;
    if (net > 0) positiveSkills.push(skill);
    else negativeSkills.push(skill);
  }

  const skillAdjustment = clamp(skillNetSum * PER_SKILL_POINTS, -MAX_SKILL_ADJUSTMENT, MAX_SKILL_ADJUSTMENT);
  const companyNet = signals.companyNet.get(job.company.toLowerCase()) ?? 0;
  const companyAdjustment = clamp(companyNet * PER_COMPANY_POINTS, -MAX_COMPANY_ADJUSTMENT, MAX_COMPANY_ADJUSTMENT);

  const positiveReasons: string[] = [];
  const negativeReasons: string[] = [];
  if (positiveSkills.length > 0) positiveReasons.push(`You've pursued jobs needing ${positiveSkills.slice(0, 2).join(", ")} before`);
  if (companyNet > 0) positiveReasons.push(`You've pursued other ${job.company} roles before`);
  if (negativeSkills.length > 0) negativeReasons.push(`You've skipped jobs needing ${negativeSkills.slice(0, 2).join(", ")} before`);
  if (companyNet < 0) negativeReasons.push(`You've skipped other ${job.company} roles before`);

  return { adjustment: skillAdjustment + companyAdjustment, positiveReasons, negativeReasons };
}
