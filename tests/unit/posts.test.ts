import { describe, it, expect } from "vitest";
import { PILLARS, findPillar } from "@/lib/posts/pillars";
import { templateSinglePost, templateThread, templateBuildUpdate } from "@/lib/posts/templates";
import { formatBuildActivity } from "@/lib/posts/buildUpdateContext";

describe("pillars", () => {
  it("has exactly the six pillars from the spec", () => {
    expect(PILLARS.map((p) => p.id).sort()).toEqual(
      ["pm-lessons", "dev-to-pm", "building-in-public", "product-teardown", "technical-learning", "job-search-insight"].sort()
    );
  });
  it("findPillar looks up by id and returns undefined otherwise", () => {
    expect(findPillar("pm-lessons")?.label).toBe("PM lessons");
    expect(findPillar("nope")).toBeUndefined();
  });
});

describe("templateSinglePost / templateThread", () => {
  it("returns a non-empty single post for every pillar", () => {
    for (const pillar of PILLARS) {
      expect(templateSinglePost(pillar).length).toBeGreaterThan(0);
    }
  });

  it("returns a thread of 4-7 parts", () => {
    for (const pillar of PILLARS) {
      const thread = templateThread(pillar);
      expect(thread.length).toBeGreaterThanOrEqual(4);
      expect(thread.length).toBeLessThanOrEqual(7);
    }
  });
});

describe("templateBuildUpdate / formatBuildActivity", () => {
  it("never invents commit numbers — uses exactly what's passed in", () => {
    const activity = [{ name: "command-center", commitsToday: 2, commitsThisWeek: 5, activityStatus: "Active" }];
    const text = templateBuildUpdate(activity);
    expect(text).toContain("5 commits");
    expect(text).toContain("command-center");
  });

  it("gives an honest message with no activity instead of fabricating one", () => {
    expect(templateBuildUpdate([])).toMatch(/quiet week/i);
  });

  it("formats multiple projects' activity as readable lines", () => {
    const text = formatBuildActivity([
      { name: "a", commitsToday: 1, commitsThisWeek: 3, activityStatus: "Active" },
      { name: "b", commitsToday: 0, commitsThisWeek: 1, activityStatus: "Slowing" },
    ]);
    expect(text).toContain("a: 3 commit(s) this week (active today)");
    expect(text).toContain("b: 1 commit(s) this week");
  });
});
