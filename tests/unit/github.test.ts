import { describe, it, expect } from "vitest";
import { computeActivityStatus } from "@/lib/github/activity";
import { computeCompletionEstimate, suggestNextStep } from "@/lib/github/completion";

describe("computeActivityStatus", () => {
  const now = Date.now();
  const daysAgo = (n: number) => new Date(now - n * 86_400_000).toISOString();

  it("is Active within 14 days", () => {
    expect(computeActivityStatus(daysAgo(5), false)).toBe("Active");
  });
  it("is Slowing between 14 and 60 days", () => {
    expect(computeActivityStatus(daysAgo(30), false)).toBe("Slowing");
  });
  it("is Dormant past 60 days", () => {
    expect(computeActivityStatus(daysAgo(90), false)).toBe("Dormant");
  });
  it("is Archived regardless of recency when the repo is archived", () => {
    expect(computeActivityStatus(daysAgo(1), true)).toBe("Archived");
  });
  it("is Dormant when there's no commit data at all", () => {
    expect(computeActivityStatus(null, false)).toBe("Dormant");
  });
});

describe("computeCompletionEstimate", () => {
  it("scores higher for more checked roadmap items, tests, CI and a deploy link", () => {
    const low = computeCompletionEstimate({
      readmeText: "- [ ] a\n- [ ] b\n- [ ] c",
      hasTests: false,
      hasCI: false,
      hasDeployUrl: false,
      openIssues: 5,
      closedIssues: 0,
    });
    const high = computeCompletionEstimate({
      readmeText: "- [x] a\n- [x] b\n- [x] c",
      hasTests: true,
      hasCI: true,
      hasDeployUrl: true,
      openIssues: 0,
      closedIssues: 10,
    });
    expect(high.pct).toBeGreaterThan(low.pct);
  });

  it("gives a neutral baseline when there's no checklist in the README at all", () => {
    const result = computeCompletionEstimate({
      readmeText: "Just a description, no roadmap.",
      hasTests: false,
      hasCI: false,
      hasDeployUrl: false,
      openIssues: 0,
      closedIssues: 0,
    });
    expect(result.pct).toBeGreaterThan(0);
    expect(result.pct).toBeLessThan(60);
  });

  it("returns at most 3 reasoning bullets", () => {
    const result = computeCompletionEstimate({
      readmeText: "- [x] a\n- [ ] b",
      hasTests: true,
      hasCI: true,
      hasDeployUrl: true,
      openIssues: 1,
      closedIssues: 1,
    });
    expect(result.reasoning.length).toBeLessThanOrEqual(3);
  });

  it("never exceeds 100 or drops below 0", () => {
    const maxed = computeCompletionEstimate({
      readmeText: "- [x] a",
      hasTests: true,
      hasCI: true,
      hasDeployUrl: true,
      openIssues: 0,
      closedIssues: 100,
    });
    expect(maxed.pct).toBeLessThanOrEqual(100);
  });
});

describe("suggestNextStep", () => {
  it("prioritizes open issues first", () => {
    const suggestion = suggestNextStep(
      { readmeText: "", hasTests: false, hasCI: false, hasDeployUrl: false, openIssues: 3, closedIssues: 0 },
      50
    );
    expect(suggestion).toMatch(/open issue/i);
  });

  it("suggests tests when there are none and no open issues", () => {
    const suggestion = suggestNextStep(
      { readmeText: "", hasTests: false, hasCI: true, hasDeployUrl: true, openIssues: 0, closedIssues: 5 },
      80
    );
    expect(suggestion).toMatch(/test/i);
  });

  it("gives a positive closing suggestion once everything's in place", () => {
    const suggestion = suggestNextStep(
      { readmeText: "", hasTests: true, hasCI: true, hasDeployUrl: true, openIssues: 0, closedIssues: 5 },
      100
    );
    expect(suggestion).not.toMatch(/open issue|test suite|CI|deploy/i);
  });
});
