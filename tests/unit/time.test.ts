import { describe, it, expect } from "vitest";
import { isWithinHours, hoursSince } from "@/lib/time";

describe("time / Asia-Kolkata 24h window", () => {
  const reference = new Date("2026-06-15T12:00:00.000Z");

  it("includes a post from 23 hours ago", () => {
    const posted = new Date(reference.getTime() - 23 * 60 * 60 * 1000).toISOString();
    expect(isWithinHours(posted, 24, reference)) .toBe(true);
  });

  it("excludes a post from 25 hours ago", () => {
    const posted = new Date(reference.getTime() - 25 * 60 * 60 * 1000).toISOString();
    expect(isWithinHours(posted, 24, reference)).toBe(false);
  });

  it("is a sliding window across the IST midnight boundary, not a calendar-day cutoff", () => {
    // 2026-06-15T12:00:00Z reference == 2026-06-15 17:30 IST.
    // A post at 2026-06-15T00:30:00Z == 2026-06-15 06:00 IST — a different IST calendar day's morning,
    // but well within the last 24 rolling hours.
    const posted = "2026-06-15T00:30:00.000Z";
    expect(hoursSince(posted, reference)).toBeCloseTo(11.5, 1);
    expect(isWithinHours(posted, 24, reference)).toBe(true);
  });

  it("treats a null/unknown posted date as never within any window", () => {
    expect(isWithinHours(null, 24, reference)).toBe(false);
    expect(isWithinHours(null, 24 * 365, reference)).toBe(false);
  });
});
