import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import { PROFILE_DIR, PROFILE_EXAMPLE_DIR } from "@/lib/config";

export interface Profile {
  name: string;
  email: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
  years_of_experience?: number;
  notice_period_days?: number;
  current_ctc_lpa?: number | null;
  expected_ctc_lpa?: number | null;
  work_authorization?: string;
  willing_to_relocate?: boolean;
  relocate_cities?: string[];
}

export interface JobPreferences {
  posted_within_hours: number;
  roles: string[];
  exclude_keywords: string[];
  experience_years: { min: number; max: number };
  locations: string[];
  work_modes: string[];
  salary_lpa: { min: number | null; max: number | null };
  companies_block: string[];
}

function dirFor(filename: string): string {
  const real = path.join(PROFILE_DIR, filename);
  if (fs.existsSync(real)) return real;
  return path.join(PROFILE_EXAMPLE_DIR, filename);
}

function readText(filename: string): string {
  const file = dirFor(filename);
  if (!fs.existsSync(file)) return "";
  return fs.readFileSync(file, "utf-8");
}

function readYaml<T>(filename: string): T {
  const text = readText(filename);
  return (yaml.load(text) ?? {}) as T;
}

export function getProfile(): Profile {
  return readYaml<Profile>("profile.yaml");
}

export function getJobPreferences(): JobPreferences {
  return readYaml<JobPreferences>("job_preferences.yaml");
}

export function getStories(): string {
  return readText("stories.md");
}

export async function getResume(): Promise<string> {
  const pdfPath = path.join(PROFILE_DIR, "resume.pdf");
  if (fs.existsSync(pdfPath)) {
    const { default: pdfParse } = await import("pdf-parse");
    const buf = fs.readFileSync(pdfPath);
    const data = await pdfParse(buf);
    return data.text;
  }
  return readText("resume.md");
}

export function isUsingSampleProfile(): boolean {
  return !fs.existsSync(path.join(PROFILE_DIR, "profile.yaml"));
}

export function saveProfile(profile: Profile) {
  ensureProfileDir();
  fs.writeFileSync(path.join(PROFILE_DIR, "profile.yaml"), yaml.dump(profile), "utf-8");
}

export function saveJobPreferences(prefs: JobPreferences) {
  ensureProfileDir();
  fs.writeFileSync(path.join(PROFILE_DIR, "job_preferences.yaml"), yaml.dump(prefs), "utf-8");
}

export function saveStories(markdown: string) {
  ensureProfileDir();
  fs.writeFileSync(path.join(PROFILE_DIR, "stories.md"), markdown, "utf-8");
}

export function saveResumeMarkdown(markdown: string) {
  ensureProfileDir();
  fs.writeFileSync(path.join(PROFILE_DIR, "resume.md"), markdown, "utf-8");
}

function ensureProfileDir() {
  if (!fs.existsSync(PROFILE_DIR)) fs.mkdirSync(PROFILE_DIR, { recursive: true });
}
