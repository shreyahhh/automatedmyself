import { describe, it, expect } from "vitest";
import { toInrLpa, cityTierFor, experienceBandFor, estimateFromBaseline, estimateFromComparables } from "@/lib/jobs/salary";

const rates = { USD: 88, EUR: 95, INR: 1 };

describe("toInrLpa", () => {
  it("treats INR amounts as already-raw annual rupees and divides by 1e5 for LPA", () => {
    expect(toInrLpa(1_200_000, "INR", rates)).toBeCloseTo(12, 5);
  });

  it("converts a foreign-currency annual salary to INR LPA", () => {
    expect(toInrLpa(140_000, "USD", rates)).toBeCloseTo((140_000 * 88) / 100_000, 5);
  });

  it("annualizes a monthly figure before converting", () => {
    expect(toInrLpa(100_000, "INR", rates, "month")).toBeCloseTo(12, 5);
  });

  it("falls back to a 1:1 rate for an unknown currency instead of throwing", () => {
    expect(toInrLpa(100_000, "XYZ", rates)).toBeCloseTo(1, 5);
  });
});

describe("cityTierFor", () => {
  it("classifies a known tier-1 city", () => {
    expect(cityTierFor("Bangalore", "onsite")).toBe("tier1");
  });
  it("classifies a remote-global role", () => {
    expect(cityTierFor("Remote-Global", "remote")).toBe("remote_global");
  });
  it("falls back to tier2 for anything else", () => {
    expect(cityTierFor("Lucknow", "onsite")).toBe("tier2");
  });
  it("treats a null location as remote_global only when remote, else tier2", () => {
    expect(cityTierFor(null, "remote")).toBe("remote_global");
    expect(cityTierFor(null, "onsite")).toBe("tier2");
  });
});

describe("experienceBandFor", () => {
  it("buckets correctly", () => {
    expect(experienceBandFor(0.5)).toBe("0-1");
    expect(experienceBandFor(2)).toBe("1-3");
    expect(experienceBandFor(6)).toBe("3+");
    expect(experienceBandFor(null)).toBe("1-3"); // default assumption
  });
});

describe("estimateFromBaseline", () => {
  it("returns a sane range for a known role/band/tier and explains itself", () => {
    const est = estimateFromBaseline("PM", "tier1", "1-3");
    expect(est.minLpa).toBeLessThan(est.maxLpa);
    expect(est.reason).toMatch(/baseline/i);
  });

  it("falls back to 'Other' for an unrecognized role category", () => {
    const est = estimateFromBaseline(undefined, "tier1", "1-3");
    expect(est.minLpa).toBeGreaterThan(0);
  });
});

describe("estimateFromComparables", () => {
  it("returns null with no comparables", () => {
    expect(estimateFromComparables([])).toBeNull();
  });

  it("uses the median of comparable listed salaries", () => {
    const est = estimateFromComparables([
      { minLpa: 10, maxLpa: 15 },
      { minLpa: 12, maxLpa: 18 },
      { minLpa: 14, maxLpa: 20 },
    ]);
    expect(est?.minLpa).toBe(12);
    expect(est?.maxLpa).toBe(18);
  });

  it("averages the two middle values for an even number of comparables, not just the upper-middle one", () => {
    // Regression: this previously returned the upper-middle value only, biasing the estimate high.
    const est = estimateFromComparables([
      { minLpa: 10, maxLpa: 15 },
      { minLpa: 12, maxLpa: 19 },
    ]);
    expect(est?.minLpa).toBe(11);
    expect(est?.maxLpa).toBe(17);
  });
});
