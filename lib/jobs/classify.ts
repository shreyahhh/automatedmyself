import type { RoleCategory, WorkMode } from "./sources/types";

const SKILL_KEYWORDS = [
  "React", "TypeScript", "JavaScript", "Node.js", "Python", "SQL", "Electron", "Vite",
  "Next.js", "GraphQL", "REST", "AWS", "GCP", "Azure", "Docker", "Kubernetes", "CI/CD",
  "Figma", "SQL", "Product Analytics", "A/B testing", "SQL", "Roadmapping", "Agile",
  "Scrum", "User Research", "Go", "Java", "Rust", "C++", "Swift", "Kotlin", "Ruby",
  "Django", "Flask", "Express", "PostgreSQL", "MongoDB", "Redis", "Tailwind", "HTML",
  "CSS", "Prioritization", "Stakeholder management", "Analytics", "SaaS", "B2B", "B2C",
  "Data Analysis", "Excel", "Jira", "Notion", "Wireframing", "API design",
];

export function extractSkills(text: string): string[] {
  const found = new Set<string>();
  for (const skill of SKILL_KEYWORDS) {
    const re = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (re.test(text)) found.add(skill);
  }
  return Array.from(found);
}

export function classifyRole(title: string): RoleCategory {
  const t = title.toLowerCase();
  if (/\bapm\b|associate product manager/.test(t)) return "APM";
  if (/founder'?s office|chief of staff/.test(t)) return "Founder's Office";
  if (/product manager|product owner/.test(t)) return "PM";
  if (/product analyst|data analyst|business analyst/.test(t)) return "Analyst";
  if (/engineer|developer|swe|sde/.test(t)) return "Engineer";
  return "Other";
}

export function guessSeniority(title: string): string | undefined {
  const t = title.toLowerCase();
  if (/\bintern\b/.test(t)) return "Intern";
  if (/\bprincipal\b/.test(t)) return "Principal";
  if (/\bstaff\b/.test(t)) return "Staff";
  if (/\bsenior\b|\bsr\.?\b/.test(t)) return "Senior";
  if (/\blead\b/.test(t)) return "Lead";
  if (/\bjunior\b|\bjr\.?\b|\bassociate\b/.test(t)) return "Junior/Associate";
  return undefined;
}

export function detectWorkMode(text: string, location?: string | null): WorkMode {
  const haystack = `${text} ${location ?? ""}`.toLowerCase();
  if (/\bremote\b/.test(haystack) && !/\bno remote\b|\bremote not\b/.test(haystack)) {
    if (/\bhybrid\b/.test(haystack)) return "hybrid";
    return "remote";
  }
  if (/\bhybrid\b/.test(haystack)) return "hybrid";
  if (/\bonsite\b|\bon-site\b|\bin office\b|\bin-office\b/.test(haystack)) return "onsite";
  return "unknown";
}

export function mentionsCoverLetter(text: string): boolean {
  return /cover letter/i.test(text);
}

export function mentionsScreeningQuestions(text: string): boolean {
  return /screening question|application question|why do you want to work|why are you interested/i.test(text);
}

export function makeDedupeKey(company: string, title: string, location: string | null): string {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .split(" ")
      .filter(Boolean)
      .sort()
      .join(" ");
  return `${norm(company)}|${norm(title)}|${norm(location ?? "")}`;
}
