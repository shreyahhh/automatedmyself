import { describe, it, expect } from "vitest";
import { isFollowUpDue } from "@/lib/jobs/followUp";

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

describe("isFollowUpDue", () => {
  const appliedWeekAgo = { id: "job-1", status: "Applied", statusUpdatedAt: daysAgoIso(8) };

  it("is false for a job that isn't in Applied status", () => {
    expect(isFollowUpDue({ ...appliedWeekAgo, status: "Interviewing" }, [])).toBe(false);
  });

  it("is false when applied less than 7 days ago", () => {
    expect(isFollowUpDue({ ...appliedWeekAgo, statusUpdatedAt: daysAgoIso(2) }, [])).toBe(false);
  });

  it("is false when statusUpdatedAt was never recorded", () => {
    expect(isFollowUpDue({ ...appliedWeekAgo, statusUpdatedAt: null }, [])).toBe(false);
  });

  it("is true when applied 7+ days ago with no reply since", () => {
    expect(isFollowUpDue(appliedWeekAgo, [])).toBe(true);
  });

  it("is false when a linked email arrived after the status change", () => {
    const emails = [{ linkedJobId: "job-1", receivedAt: daysAgoIso(1) }];
    expect(isFollowUpDue(appliedWeekAgo, emails)).toBe(false);
  });

  it("ignores a reply that arrived before the status change", () => {
    const emails = [{ linkedJobId: "job-1", receivedAt: daysAgoIso(9) }];
    expect(isFollowUpDue(appliedWeekAgo, emails)).toBe(true);
  });

  it("ignores emails linked to a different job", () => {
    const emails = [{ linkedJobId: "job-2", receivedAt: daysAgoIso(1) }];
    expect(isFollowUpDue(appliedWeekAgo, emails)).toBe(true);
  });
});
