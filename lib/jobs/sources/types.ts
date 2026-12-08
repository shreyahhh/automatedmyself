export type WorkMode = "remote" | "hybrid" | "onsite" | "unknown";
export type RoleCategory = "PM" | "APM" | "Engineer" | "Founder's Office" | "Analyst" | "Other";

export interface NormalizedJob {
  /** Stable key used for dedupe across sources: normalized company + title + location. */
  dedupeKey: string;
  title: string;
  company: string;
  location: string | null;
  workMode: WorkMode;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  salaryPeriod?: "year" | "month";
  /** ISO timestamp, or null if the source gave no reliable posted date. */
  postedAt: string | null;
  dateUnknown: boolean;
  source: string;
  sourceUrl: string;
  applyUrl: string;
  description: string;
  requiredSkills: string[];
  seniority?: string;
  roleCategory?: RoleCategory;
  mentionsCoverLetter: boolean;
  mentionsScreeningQuestions: boolean;
}

export interface JobFilters {
  postedWithinHours: number;
  roles: string[];
  locations: string[];
  companiesBlock?: string[];
}

export interface JobSource {
  name: string;
  /** Should never throw — catch internally and return []  so one broken source never breaks a refresh. */
  fetch(filters: JobFilters): Promise<NormalizedJob[]>;
}
