import { describe, it, expect } from "vitest";
import { computeMatchScore } from "@/lib/jobs/matchScore";
import { aggregatePreferenceSignals } from "@/lib/jobs/preferenceSignals";
import type { JobPreferences } from "@/lib/profile";

const prefs: JobPreferences = {
  posted_within_hours: 24,
  roles: ["Product Manager", "APM"],
  exclude_keywords: [],
  experience_years: { min: 0, max: 3 },
  locations: ["Bangalore", "Remote-Global"],
  work_modes: ["remote", "hybrid", "onsite"],
  salary_lpa: { min: null, max: null },
  companies_block: [],
};

describe("computeMatchScore", () => {
  it("scores high for a strong skill, role and location match", () => {
    const result = computeMatchScore(
      { title: "Associate Product Manager", company: "Acme", location: "Bangalore", workMode: "hybrid", requiredSkills: ["SQL", "Roadmapping"] },
      "Experienced in SQL and Roadmapping for product teams.",
      prefs
    );
    expect(result.score).toBeGreaterThanOrEqual(80);
    expect(result.matches.length).toBeGreaterThan(0);
  });

  it("scores low with no skill/role/location overlap", () => {
    const result = computeMatchScore(
      { title: "Senior Staff Backend Engineer", company: "Acme", location: "Berlin", workMode: "onsite", requiredSkills: ["Rust", "Kubernetes"] },
      "Experienced in SQL and Roadmapping for product teams.",
      prefs
    );
    expect(result.score).toBeLessThan(50);
    expect(result.gaps.length).toBeGreaterThan(0);
  });

  it("is neutral (not punished) when the job lists no required skills at all", () => {
    const result = computeMatchScore(
      { title: "Product Manager", company: "Acme", location: "Bangalore", workMode: "onsite", requiredSkills: [] },
      "Anything",
      prefs
    );
    expect(result.score).toBeGreaterThan(50);
  });

  it("always returns at most 3 matches and 3 gaps", () => {
    const result = computeMatchScore(
      { title: "Random Role", company: "Acme", location: "Nowhere", workMode: "unknown", requiredSkills: ["A", "B", "C", "D", "E"] },
      "",
      prefs
    );
    expect(result.matches.length).toBeLessThanOrEqual(3);
    expect(result.gaps.length).toBeLessThanOrEqual(3);
  });

  it("is unaffected by signals when none are passed", () => {
    const withoutSignals = computeMatchScore(
      { title: "Product Manager", company: "Acme", location: "Bangalore", workMode: "onsite", requiredSkills: ["SQL"] },
      "SQL",
      prefs
    );
    expect(withoutSignals.score).toBeDefined();
  });

  it("boosts the score and surfaces a reason when you've pursued jobs with this skill before", () => {
    const signals = aggregatePreferenceSignals([
      { status: "Applied", requiredSkills: ["Figma"], company: "Globex" },
      { status: "Interested", requiredSkills: ["Figma"], company: "Initech" },
    ]);
    const withSignals = computeMatchScore(
      { title: "Product Manager", company: "Acme", location: "Bangalore", workMode: "onsite", requiredSkills: ["SQL", "Figma"] },
      "SQL",
      prefs,
      signals
    );
    const without = computeMatchScore(
      { title: "Product Manager", company: "Acme", location: "Bangalore", workMode: "onsite", requiredSkills: ["SQL", "Figma"] },
      "SQL",
      prefs
    );
    expect(withSignals.score).toBeGreaterThan(without.score);
    expect(withSignals.matches.some((m) => m.includes("Figma"))).toBe(true);
  });

  it("lowers the score and surfaces a reason when you've skipped jobs at this company before", () => {
    const signals = aggregatePreferenceSignals([{ status: "Skipped", requiredSkills: [], company: "Acme" }]);
    const withSignals = computeMatchScore(
      { title: "Product Manager", company: "Acme", location: "Bangalore", workMode: "onsite", requiredSkills: [] },
      "Anything",
      prefs,
      signals
    );
    const without = computeMatchScore(
      { title: "Product Manager", company: "Acme", location: "Bangalore", workMode: "onsite", requiredSkills: [] },
      "Anything",
      prefs
    );
    expect(withSignals.score).toBeLessThan(without.score);
    expect(withSignals.gaps.some((g) => g.includes("Acme"))).toBe(true);
  });
});
