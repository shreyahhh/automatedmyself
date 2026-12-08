import { describe, it, expect } from "vitest";
import { matchesFilters, POSTED_WINDOW_ANY, type FilterableJob, type FilterOptions } from "@/lib/jobs/filters";

const now = new Date("2026-06-15T12:00:00.000Z");

const baseJob: FilterableJob = {
  title: "Associate Product Manager",
  company: "Acme",
  location: "Bangalore",
  workMode: "hybrid",
  postedAt: new Date(now.getTime() - 3 * 60 * 60 * 1000).toISOString(),
  dateUnknown: false,
  description: "Great APM role",
  salaryMin: null,
  salaryMax: null,
  salaryCurrency: null,
  salaryEstimatedMinLpa: 10,
  salaryEstimatedMaxLpa: 15,
};

const baseOpts: FilterOptions = {
  postedWithinHours: 24,
  roles: ["Product Manager", "APM"],
  excludeKeywords: ["Senior Staff", "Principal"],
  locations: ["Bangalore", "Remote-India"],
  workModes: ["remote", "hybrid", "onsite"],
  salaryLpa: { min: null, max: null },
  companiesBlock: [],
};

describe("matchesFilters", () => {
  it("passes a job that matches everything", () => {
    expect(matchesFilters(baseJob, baseOpts, now)).toBe(true);
  });

  it("excludes dateUnknown jobs under a timed window", () => {
    const job = { ...baseJob, dateUnknown: true, postedAt: null };
    expect(matchesFilters(job, baseOpts, now)).toBe(false);
  });

  it("includes dateUnknown jobs under the 'any' window", () => {
    const job = { ...baseJob, dateUnknown: true, postedAt: null };
    expect(matchesFilters(job, { ...baseOpts, postedWithinHours: POSTED_WINDOW_ANY }, now)).toBe(true);
  });

  it("excludes jobs posted outside the window", () => {
    const job = { ...baseJob, postedAt: new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString() };
    expect(matchesFilters(job, baseOpts, now)).toBe(false);
  });

  it("excludes jobs on the block list", () => {
    expect(matchesFilters(baseJob, { ...baseOpts, companiesBlock: ["Acme"] }, now)).toBe(false);
  });

  it("excludes jobs whose title/description hits an exclude keyword", () => {
    const job = { ...baseJob, title: "Principal Product Manager" };
    expect(matchesFilters(job, baseOpts, now)).toBe(false);
  });

  it("excludes jobs outside the preferred locations", () => {
    const job = { ...baseJob, location: "Mumbai", workMode: "onsite" as const };
    expect(matchesFilters(job, baseOpts, now)).toBe(false);
  });

  it("includes remote jobs when remote is a preferred location regardless of exact city", () => {
    const job = { ...baseJob, location: null, workMode: "remote" as const };
    expect(matchesFilters(job, { ...baseOpts, locations: ["Remote-Global"] }, now)).toBe(true);
  });

  it("never excludes a job for ambiguous/unknown work mode", () => {
    const job = { ...baseJob, workMode: "unknown" as const };
    expect(matchesFilters(job, baseOpts, now)).toBe(true);
  });

  it("respects a salary floor against the estimated range", () => {
    expect(matchesFilters(baseJob, { ...baseOpts, salaryLpa: { min: 20, max: null } }, now)).toBe(false);
    expect(matchesFilters(baseJob, { ...baseOpts, salaryLpa: { min: 5, max: null } }, now)).toBe(true);
  });

  it("doesn't exclude a job with no salary signal at all even when a salary filter is set", () => {
    const job = { ...baseJob, salaryEstimatedMinLpa: null, salaryEstimatedMaxLpa: null };
    expect(matchesFilters(job, { ...baseOpts, salaryLpa: { min: 50, max: null } }, now)).toBe(true);
  });
});
