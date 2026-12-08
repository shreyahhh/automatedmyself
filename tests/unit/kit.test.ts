import { describe, it, expect } from "vitest";
import { computeFactualAnswer } from "@/lib/kit/factualAnswers";
import { templateCoverLetter, templateColdEmail } from "@/lib/kit/templates";
import { STANDARD_QUESTIONS, findStandardQuestion } from "@/lib/kit/questions";
import type { Profile } from "@/lib/profile";

const profile: Profile = {
  name: "{{NAME}}",
  email: "{{EMAIL}}",
  years_of_experience: 2,
  notice_period_days: 30,
  expected_ctc_lpa: 15,
  willing_to_relocate: true,
  relocate_cities: ["Bangalore", "Remote"],
};

describe("computeFactualAnswer", () => {
  it("answers notice period straight from profile", () => {
    expect(computeFactualAnswer("notice-period", profile)).toContain("30 days");
  });

  it("answers immediate availability for a zero-day notice period", () => {
    expect(computeFactualAnswer("notice-period", { ...profile, notice_period_days: 0 })).toMatch(/immediately/i);
  });

  it("never invents a CTC figure that isn't in the profile", () => {
    const answer = computeFactualAnswer("expected-ctc", { ...profile, expected_ctc_lpa: null });
    expect(answer).not.toMatch(/\d/);
  });

  it("includes relocation cities only when they're actually set", () => {
    expect(computeFactualAnswer("relocation", profile)).toContain("Bangalore");
    expect(computeFactualAnswer("relocation", { ...profile, willing_to_relocate: false })).not.toContain("Bangalore");
  });

  it("returns null for a question it doesn't know how to answer factually", () => {
    expect(computeFactualAnswer("why-company", profile)).toBeNull();
  });
});

describe("STANDARD_QUESTIONS", () => {
  it("marks exactly the expected set as factual", () => {
    const factualIds = STANDARD_QUESTIONS.filter((q) => q.factual).map((q) => q.id).sort();
    expect(factualIds).toEqual(["expected-ctc", "notice-period", "relocation", "years-experience"].sort());
  });

  it("findStandardQuestion looks up by id", () => {
    expect(findStandardQuestion("why-company")?.factual).toBe(false);
    expect(findStandardQuestion("nonexistent")).toBeUndefined();
  });
});

describe("templates (no-LLM fallback)", () => {
  const job = { title: "Associate Product Manager", company: "Acme", requiredSkills: ["SQL", "Roadmapping"] };

  it("builds a cover letter that mentions the company and role without inventing a resume project", () => {
    const letter = templateCoverLetter(job, profile, "No projects section here.");
    expect(letter).toContain("Acme");
    expect(letter).toContain("Associate Product Manager");
    expect(letter).toContain("2 year"); // from profile, not invented
  });

  it("builds a cold email referencing the real company and role", () => {
    const email = templateColdEmail(job, profile);
    expect(email).toContain("Acme");
    expect(email).toMatch(/Subject:/);
  });
});
