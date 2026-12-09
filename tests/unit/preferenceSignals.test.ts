import { describe, it, expect } from "vitest";
import { aggregatePreferenceSignals, personalizationFor } from "@/lib/jobs/preferenceSignals";

describe("aggregatePreferenceSignals", () => {
  it("counts Applied/Interested/Interviewing/Offer as positive signals", () => {
    const signals = aggregatePreferenceSignals([
      { status: "Applied", requiredSkills: ["SQL"], company: "Acme" },
      { status: "Interested", requiredSkills: ["SQL"], company: "Acme" },
      { status: "Interviewing", requiredSkills: ["SQL"], company: "Acme" },
      { status: "Offer", requiredSkills: ["SQL"], company: "Acme" },
    ]);
    expect(signals.skillNet.get("sql")).toBe(4);
    expect(signals.companyNet.get("acme")).toBe(4);
  });

  it("counts Skipped as negative", () => {
    const signals = aggregatePreferenceSignals([{ status: "Skipped", requiredSkills: ["Rust"], company: "Initech" }]);
    expect(signals.skillNet.get("rust")).toBe(-1);
  });

  it("ignores New and Rejected — neither is a preference signal", () => {
    const signals = aggregatePreferenceSignals([
      { status: "New", requiredSkills: ["Rust"], company: "Initech" },
      { status: "Rejected", requiredSkills: ["Go"], company: "Globex" },
    ]);
    expect(signals.skillNet.size).toBe(0);
    expect(signals.companyNet.size).toBe(0);
  });

  it("is case-insensitive on skill and company keys", () => {
    const signals = aggregatePreferenceSignals([{ status: "Applied", requiredSkills: ["SQL"], company: "Acme" }]);
    expect(signals.skillNet.get("sql")).toBe(1);
    expect(signals.companyNet.get("acme")).toBe(1);
  });
});

describe("personalizationFor", () => {
  it("returns zero adjustment and no reasons for a job with no prior signal", () => {
    const signals = aggregatePreferenceSignals([]);
    const result = personalizationFor({ requiredSkills: ["SQL"], company: "Acme" }, signals);
    expect(result.adjustment).toBe(0);
    expect(result.positiveReasons).toEqual([]);
    expect(result.negativeReasons).toEqual([]);
  });

  it("adjusts upward and explains when skills/company have positive history", () => {
    const signals = aggregatePreferenceSignals([
      { status: "Applied", requiredSkills: ["Figma"], company: "Acme" },
      { status: "Interested", requiredSkills: ["Figma"], company: "Acme" },
    ]);
    const result = personalizationFor({ requiredSkills: ["Figma"], company: "Acme" }, signals);
    expect(result.adjustment).toBeGreaterThan(0);
    expect(result.positiveReasons.join(" ")).toMatch(/Figma/);
    expect(result.positiveReasons.join(" ")).toMatch(/Acme/);
  });

  it("adjusts downward and explains when skills/company have negative history", () => {
    const signals = aggregatePreferenceSignals([{ status: "Skipped", requiredSkills: ["Rust"], company: "Initech" }]);
    const result = personalizationFor({ requiredSkills: ["Rust"], company: "Initech" }, signals);
    expect(result.adjustment).toBeLessThan(0);
    expect(result.negativeReasons.length).toBeGreaterThan(0);
  });

  it("caps the adjustment rather than letting it grow unbounded", () => {
    const decisions = Array.from({ length: 50 }, () => ({ status: "Applied", requiredSkills: ["SQL"], company: "Acme" }));
    const signals = aggregatePreferenceSignals(decisions);
    const result = personalizationFor({ requiredSkills: ["SQL"], company: "Acme" }, signals);
    expect(result.adjustment).toBeLessThanOrEqual(20); // max skill (12) + max company (8)
  });
});
