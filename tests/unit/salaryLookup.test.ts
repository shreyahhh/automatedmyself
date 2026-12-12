import { describe, it, expect } from "vitest";
import { parseLpaPairs } from "@/lib/jobs/salaryLookup";

describe("parseLpaPairs", () => {
  it("parses a plain range with the LPA suffix", () => {
    expect(parseLpaPairs("Salary range is 10-15 LPA for this role")).toEqual([{ min: 10, max: 15 }]);
  });

  it("parses a rupee-prefixed single figure as a flat min/max", () => {
    expect(parseLpaPairs("₹12 LPA")).toEqual([{ min: 12, max: 12 }]);
  });

  it("parses 'to' and en-dash as range separators", () => {
    expect(parseLpaPairs("Rs. 8 to 12 lakhs per annum")).toEqual([{ min: 8, max: 12 }]);
    expect(parseLpaPairs("9–14 LPA")).toEqual([{ min: 9, max: 14 }]);
  });

  it("finds multiple ranges across a longer text", () => {
    expect(parseLpaPairs("Glassdoor says 10-14 LPA, AmbitionBox says 11-16 LPA")).toEqual([
      { min: 10, max: 14 },
      { min: 11, max: 16 },
    ]);
  });

  it("rejects an out-of-bounds number that happens to sit near the word lakhs", () => {
    expect(parseLpaPairs("over 50000 lakhs of people use this product")).toEqual([]);
  });

  it("returns an empty array when nothing looks like a salary figure", () => {
    expect(parseLpaPairs("Great place to work, read our reviews")).toEqual([]);
  });
});
