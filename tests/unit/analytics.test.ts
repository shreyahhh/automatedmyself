import { describe, it, expect } from "vitest";
import { computeFunnel, computeResponseStats, computeGroupedResponseStats } from "@/lib/jobs/analytics";

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

describe("computeFunnel", () => {
  it("counts jobs per pipeline status, including zero-count stages", () => {
    const funnel = computeFunnel([{ status: "New" }, { status: "New" }, { status: "Applied" }]);
    expect(funnel).toEqual([
      { status: "New", count: 2 },
      { status: "Interested", count: 0 },
      { status: "Applied", count: 1 },
      { status: "Interviewing", count: 0 },
      { status: "Offer", count: 0 },
      { status: "Rejected", count: 0 },
      { status: "Skipped", count: 0 },
    ]);
  });
});

describe("computeResponseStats", () => {
  it("is all-zero/null with no eligible jobs", () => {
    const stats = computeResponseStats([{ id: "1", status: "New", statusUpdatedAt: null }], []);
    expect(stats).toEqual({ respondedCount: 0, totalApplied: 0, responseRate: 0, medianDaysToFirstReply: null });
  });

  it("counts a response for any linked email, regardless of current status", () => {
    const jobs = [
      { id: "1", status: "Applied", statusUpdatedAt: daysAgoIso(10) },
      { id: "2", status: "Interviewing", statusUpdatedAt: daysAgoIso(20) },
      { id: "3", status: "Applied", statusUpdatedAt: daysAgoIso(5) },
    ];
    const emails = [
      { linkedJobId: "1", receivedAt: daysAgoIso(2) },
      { linkedJobId: "2", receivedAt: daysAgoIso(15) },
    ];
    const stats = computeResponseStats(jobs, emails);
    expect(stats.respondedCount).toBe(2);
    expect(stats.totalApplied).toBe(3);
    expect(stats.responseRate).toBeCloseTo(2 / 3);
  });

  it("excludes New/Interested/Skipped jobs from the eligible pool", () => {
    const jobs = [{ id: "1", status: "Skipped", statusUpdatedAt: null }];
    expect(computeResponseStats(jobs, []).totalApplied).toBe(0);
  });

  it("computes median reply lag only from jobs still in Applied status", () => {
    const jobs = [
      { id: "1", status: "Applied", statusUpdatedAt: daysAgoIso(10) }, // reply 4 days after applying
      { id: "2", status: "Applied", statusUpdatedAt: daysAgoIso(8) }, // reply 2 days after applying
      { id: "3", status: "Interviewing", statusUpdatedAt: daysAgoIso(30) }, // excluded: no longer "Applied"
    ];
    const emails = [
      { linkedJobId: "1", receivedAt: daysAgoIso(6) },
      { linkedJobId: "2", receivedAt: daysAgoIso(6) },
      { linkedJobId: "3", receivedAt: daysAgoIso(1) },
    ];
    expect(computeResponseStats(jobs, emails).medianDaysToFirstReply).toBeCloseTo(3);
  });

  it("ignores an email that arrived before the applied date", () => {
    const jobs = [{ id: "1", status: "Applied", statusUpdatedAt: daysAgoIso(5) }];
    const emails = [{ linkedJobId: "1", receivedAt: daysAgoIso(9) }];
    const stats = computeResponseStats(jobs, emails);
    expect(stats.respondedCount).toBe(1); // still counts toward response rate
    expect(stats.medianDaysToFirstReply).toBeNull(); // but not toward reply-lag, since it predates applying
  });
});

describe("computeGroupedResponseStats", () => {
  it("splits response rate per group", () => {
    const jobs = [
      { id: "1", status: "Applied", statusUpdatedAt: daysAgoIso(5), source: "Greenhouse" },
      { id: "2", status: "Applied", statusUpdatedAt: daysAgoIso(5), source: "LinkedIn" },
      { id: "3", status: "Interviewing", statusUpdatedAt: daysAgoIso(5), source: "Greenhouse" },
    ];
    const emails = [{ linkedJobId: "1", receivedAt: daysAgoIso(2) }];
    const result = computeGroupedResponseStats(jobs, emails, (j) => [j.source]);
    expect(result).toEqual([
      { group: "Greenhouse", respondedCount: 1, totalApplied: 2, responseRate: 0.5 },
      { group: "LinkedIn", respondedCount: 0, totalApplied: 1, responseRate: 0 },
    ]);
  });

  it("counts a job toward every group it belongs to, so totals can exceed the overall count", () => {
    const jobs = [{ id: "1", status: "Applied", statusUpdatedAt: daysAgoIso(5), sources: ["Greenhouse", "LinkedIn"] }];
    const result = computeGroupedResponseStats(jobs, [], (j) => j.sources);
    expect(result.map((r) => r.group)).toEqual(expect.arrayContaining(["Greenhouse", "LinkedIn"]));
    expect(result.every((r) => r.totalApplied === 1)).toBe(true);
  });

  it("excludes jobs not yet Applied-or-further, same eligibility as computeResponseStats", () => {
    const jobs = [{ id: "1", status: "New", statusUpdatedAt: null, source: "Greenhouse" }];
    expect(computeGroupedResponseStats(jobs, [], (j) => [j.source])).toEqual([]);
  });

  it("sorts groups by sample size, largest first", () => {
    const jobs = [
      { id: "1", status: "Applied", statusUpdatedAt: daysAgoIso(5), source: "Small" },
      { id: "2", status: "Applied", statusUpdatedAt: daysAgoIso(5), source: "Big" },
      { id: "3", status: "Applied", statusUpdatedAt: daysAgoIso(5), source: "Big" },
    ];
    const result = computeGroupedResponseStats(jobs, [], (j) => [j.source]);
    expect(result.map((r) => r.group)).toEqual(["Big", "Small"]);
  });
});
