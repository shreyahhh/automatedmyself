import { describe, it, expect } from "vitest";
import { computeSkillGaps, matchProjectsToGaps } from "@/lib/jobs/skillGaps";

describe("computeSkillGaps", () => {
  it("counts only skills missing from the resume, not ones already covered", () => {
    const jobsList = [
      { requiredSkills: ["SQL", "Figma"] },
      { requiredSkills: ["SQL", "Figma"] },
      { requiredSkills: ["SQL"] },
    ];
    const resumeSkills = new Set(["sql"]);
    const gaps = computeSkillGaps(jobsList, resumeSkills);
    expect(gaps).toEqual([{ skill: "Figma", count: 2, pctOfJobs: 2 / 3 }]);
  });

  it("sorts most-common gap first", () => {
    const jobsList = [
      { requiredSkills: ["Figma"] },
      { requiredSkills: ["Figma", "SQL"] },
      { requiredSkills: ["SQL"] },
    ];
    const gaps = computeSkillGaps(jobsList, new Set());
    expect(gaps.map((g) => g.skill)).toEqual(["Figma", "SQL"]);
  });

  it("is case-insensitive when matching against the resume but keeps the job's original casing for display", () => {
    const jobsList = [{ requiredSkills: ["SQL"] }];
    const resumeSkills = new Set(["sql"]);
    expect(computeSkillGaps(jobsList, resumeSkills)).toEqual([]);
  });

  it("returns an empty array when there are no jobs", () => {
    expect(computeSkillGaps([], new Set())).toEqual([]);
  });

  it("returns an empty array when the resume already covers every skill", () => {
    const jobsList = [{ requiredSkills: ["SQL", "Figma"] }];
    expect(computeSkillGaps(jobsList, new Set(["sql", "figma"]))).toEqual([]);
  });
});

describe("matchProjectsToGaps", () => {
  const gaps = [
    { skill: "React", count: 6, pctOfJobs: 0.6 },
    { skill: "SQL", count: 2, pctOfJobs: 0.2 },
  ];

  it("matches a project's languages against gap skills, case-insensitively", () => {
    const result = matchProjectsToGaps([{ id: "p1", languages: ["react", "TypeScript"] }], gaps);
    expect(result).toEqual([{ projectId: "p1", matchedSkills: [gaps[0]] }]);
  });

  it("omits a project with no matching gap skill", () => {
    const result = matchProjectsToGaps([{ id: "p1", languages: ["Rust"] }], gaps);
    expect(result).toEqual([]);
  });

  it("sorts projects by total gap demand, highest first", () => {
    const result = matchProjectsToGaps(
      [
        { id: "sql-only", languages: ["SQL"] },
        { id: "react-and-sql", languages: ["React", "SQL"] },
      ],
      gaps
    );
    expect(result.map((m) => m.projectId)).toEqual(["react-and-sql", "sql-only"]);
  });

  it("returns an empty array when there are no gaps to match against", () => {
    expect(matchProjectsToGaps([{ id: "p1", languages: ["React"] }], [])).toEqual([]);
  });
});
