import { describe, it, expect } from "vitest";
import { dedupeJobs } from "@/lib/jobs/dedupe";
import { makeDedupeKey } from "@/lib/jobs/classify";
import type { NormalizedJob } from "@/lib/jobs/sources/types";

function makeJob(overrides: Partial<NormalizedJob>): NormalizedJob {
  const base: NormalizedJob = {
    dedupeKey: makeDedupeKey(overrides.company ?? "Acme", overrides.title ?? "APM", overrides.location ?? "Bangalore"),
    title: "Associate Product Manager",
    company: "Acme",
    location: "Bangalore",
    workMode: "hybrid",
    postedAt: "2026-06-14T00:00:00.000Z",
    dateUnknown: false,
    source: "greenhouse",
    sourceUrl: "https://acme.com/jobs/1",
    applyUrl: "https://acme.com/jobs/1",
    description: "short",
    requiredSkills: [],
    mentionsCoverLetter: false,
    mentionsScreeningQuestions: false,
  };
  return { ...base, ...overrides };
}

describe("dedupeJobs", () => {
  it("merges same company+title+location across sources into one row listing both sources", () => {
    const a = makeJob({ source: "greenhouse", sourceUrl: "https://acme.com/jobs/1" });
    const b = makeJob({ source: "linkedin-manual-paste", sourceUrl: "https://linkedin.com/jobs/2", description: "x" });

    const result = dedupeJobs([a, b]);
    expect(result).toHaveLength(1);
    expect(result[0]!.sources.map((s) => s.name).sort()).toEqual(["greenhouse", "linkedin-manual-paste"]);
  });

  it("keeps distinct rows for different companies/titles/locations", () => {
    const a = makeJob({ company: "Acme" });
    const b = makeJob({ company: "Globex" });
    expect(dedupeJobs([a, b])).toHaveLength(2);
  });

  it("is case/whitespace/word-order insensitive in the dedupe key", () => {
    const a = makeJob({ company: "Acme Inc", title: "Senior Backend Engineer" });
    const b = makeJob({ company: "  acme   inc ", title: "backend engineer senior" });
    expect(dedupeJobs([a, b])).toHaveLength(1);
  });

  it("prefers the version with a known posting date over one with an unknown date", () => {
    const withDate = makeJob({ dateUnknown: false, postedAt: "2026-06-14T00:00:00.000Z", description: "has date" });
    const noDate = makeJob({ dateUnknown: true, postedAt: null, description: "no date but way way longer description text" });
    const result = dedupeJobs([noDate, withDate]);
    expect(result).toHaveLength(1);
    expect(result[0]!.dateUnknown).toBe(false);
  });

  it("backfills salary from a merged duplicate that has one when the kept version lacks it", () => {
    const noSalary = makeJob({ description: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" }); // longer -> kept first
    const withSalary = makeJob({ salaryMin: 1000000, salaryMax: 1500000, salaryCurrency: "INR", description: "short" });
    const result = dedupeJobs([noSalary, withSalary]);
    expect(result).toHaveLength(1);
    expect(result[0]!.salaryMin).toBe(1000000);
  });
});
