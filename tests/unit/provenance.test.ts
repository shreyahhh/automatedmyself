import { describe, it, expect } from "vitest";
import { extractResumeBullets, findReferencedBullets } from "@/lib/kit/provenance";

const RESUME = `# {{NAME}}

## Experience

### Software Engineer — Sample Startup Inc. (2023–Present)
- Built and shipped features across a React/TypeScript frontend and a Node.js backend.
- Partnered with design and the founder on roadmap and prioritization for a small, fast-growing product team.

## Projects
- **Command Center** — a personal job-search and career dashboard (Next.js, TypeScript, SQLite).
`;

describe("extractResumeBullets", () => {
  it("pulls markdown list items and strips bold markers", () => {
    expect(extractResumeBullets(RESUME)).toEqual([
      "Built and shipped features across a React/TypeScript frontend and a Node.js backend.",
      "Partnered with design and the founder on roadmap and prioritization for a small, fast-growing product team.",
      "Command Center — a personal job-search and career dashboard (Next.js, TypeScript, SQLite).",
    ]);
  });

  it("returns an empty array when there are no list items", () => {
    expect(extractResumeBullets("# Just a heading\nSome prose.")).toEqual([]);
  });
});

describe("findReferencedBullets", () => {
  it("flags a bullet reused as a verbatim phrase", () => {
    const content = "One project I'd point to is Command Center — a personal job-search and career dashboard.";
    const result = findReferencedBullets(RESUME, content);
    expect(result.some((b) => b.startsWith("Command Center"))).toBe(true);
  });

  it("flags a bullet via distinctive shared words even when paraphrased", () => {
    const content = "I partnered closely with design and the founder, shaping the roadmap and prioritization calls.";
    const result = findReferencedBullets(RESUME, content);
    expect(result.some((b) => b.startsWith("Partnered with design"))).toBe(true);
  });

  it("doesn't flag a bullet with no real connection to the content", () => {
    const content = "I'm excited about this role and would love the opportunity to contribute.";
    expect(findReferencedBullets(RESUME, content)).toEqual([]);
  });

  it("returns an empty array when the resume has no bullets", () => {
    expect(findReferencedBullets("No bullets here.", "Some cover letter text.")).toEqual([]);
  });
});
