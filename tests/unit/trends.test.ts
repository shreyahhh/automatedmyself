import { describe, it, expect } from "vitest";
import { computeWeeklyTrends, daysSinceLastApplication, greetingFor } from "@/lib/dashboard/trends";

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = new Date("2026-06-15T12:00:00.000Z").getTime();
const daysAgo = (n: number) => new Date(NOW - n * DAY_MS).toISOString();

describe("computeWeeklyTrends", () => {
  it("counts an Applied job's statusUpdatedAt in the correct week bucket", () => {
    const jobs = [
      { status: "Applied", statusUpdatedAt: daysAgo(2), createdAt: daysAgo(2) }, // this week
      { status: "Applied", statusUpdatedAt: daysAgo(10), createdAt: daysAgo(10) }, // last week
      { status: "Applied", statusUpdatedAt: daysAgo(20), createdAt: daysAgo(20) }, // neither
    ];
    const result = computeWeeklyTrends(jobs, [], NOW);
    expect(result.applicationsThisWeek).toBe(1);
    expect(result.applicationsLastWeek).toBe(1);
  });

  it("ignores jobs that have moved past Applied — statusUpdatedAt is no longer trustworthy as an applied date", () => {
    const jobs = [{ status: "Interviewing", statusUpdatedAt: daysAgo(1), createdAt: daysAgo(1) }];
    const result = computeWeeklyTrends(jobs, [], NOW);
    expect(result.applicationsThisWeek).toBe(0);
  });

  it("counts only emails linked to a job as replies", () => {
    const emails = [
      { linkedJobId: "j1", receivedAt: daysAgo(1) },
      { linkedJobId: null, receivedAt: daysAgo(1) },
    ];
    const result = computeWeeklyTrends([], emails, NOW);
    expect(result.repliesThisWeek).toBe(1);
  });

  it("counts new jobs by createdAt regardless of status", () => {
    const jobs = [{ status: "New", statusUpdatedAt: null, createdAt: daysAgo(3) }];
    const result = computeWeeklyTrends(jobs, [], NOW);
    expect(result.newJobsThisWeek).toBe(1);
  });
});

describe("daysSinceLastApplication", () => {
  it("returns the days since the most recent Applied job", () => {
    const jobs = [
      { status: "Applied", statusUpdatedAt: daysAgo(5) },
      { status: "Applied", statusUpdatedAt: daysAgo(2) },
    ];
    expect(daysSinceLastApplication(jobs, NOW)).toBe(2);
  });

  it("ignores jobs that have moved past Applied, same reasoning as the weekly trend", () => {
    const jobs = [{ status: "Interviewing", statusUpdatedAt: daysAgo(0) }];
    expect(daysSinceLastApplication(jobs, NOW)).toBe(null);
  });

  it("returns null when there are no Applied jobs at all", () => {
    expect(daysSinceLastApplication([], NOW)).toBe(null);
  });
});

describe("greetingFor", () => {
  it("returns morning/afternoon/evening/night for the right hour ranges", () => {
    expect(greetingFor(8)).toBe("Good morning");
    expect(greetingFor(14)).toBe("Good afternoon");
    expect(greetingFor(19)).toBe("Good evening");
    expect(greetingFor(2)).toBe("Good night");
  });
});
