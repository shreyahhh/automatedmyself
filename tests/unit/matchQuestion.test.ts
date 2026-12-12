import { describe, it, expect } from "vitest";
import { findBestMatchingAnswer } from "@/lib/answers/matchQuestion";

const bank = [
  { question: "Why do you want to work at this company?", answer: "Because of the mission.", approved: true },
  { question: "What is your notice period?", answer: "30 days.", approved: true },
  { question: "Tell me about yourself.", answer: "", approved: false }, // seeded, not yet filled in
  { question: "Describe a project you're proud of.", answer: "Shipped X.", approved: false }, // answered but not re-saved
];

describe("findBestMatchingAnswer", () => {
  it("matches an exact question regardless of casing", () => {
    const result = findBestMatchingAnswer("what is your notice period?", bank);
    expect(result?.answer).toBe("30 days.");
  });

  it("matches a paraphrase sharing enough distinctive words", () => {
    const result = findBestMatchingAnswer("Why are you interested in working at our company?", bank);
    expect(result?.question).toBe("Why do you want to work at this company?");
  });

  it("ignores an unapproved entry even with an exact question match", () => {
    const result = findBestMatchingAnswer("Tell me about yourself.", bank);
    expect(result).toBe(null);
  });

  it("ignores an approved entry with a blank answer", () => {
    const result = findBestMatchingAnswer("Describe a project you're proud of.", bank);
    expect(result).toBe(null);
  });

  it("returns null for a genuinely unrelated question", () => {
    const result = findBestMatchingAnswer("What's your favorite color?", bank);
    expect(result).toBe(null);
  });

  it("returns null against an empty bank", () => {
    expect(findBestMatchingAnswer("Why do you want to work here?", [])).toBe(null);
  });
});
