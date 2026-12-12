import { describe, it, expect } from "vitest";
import { loadQuestionBank, questionsToAdd } from "@/lib/answers/questionBank";

describe("loadQuestionBank", () => {
  it("loads a non-empty list of questions from data/question_bank.yaml", () => {
    const bank = loadQuestionBank();
    expect(bank.length).toBeGreaterThan(10);
    expect(bank).toContain("Tell me about yourself.");
  });
});

describe("questionsToAdd", () => {
  it("returns everything when nothing exists yet", () => {
    expect(questionsToAdd(["Q1", "Q2"], [])).toEqual(["Q1", "Q2"]);
  });

  it("excludes a question that already exists, case-insensitively and trimmed", () => {
    expect(questionsToAdd(["Tell me about yourself."], ["  tell me about yourself.  "])).toEqual([]);
  });

  it("only adds the genuinely new ones out of a mixed list", () => {
    expect(questionsToAdd(["Q1", "Q2", "Q3"], ["q2"])).toEqual(["Q1", "Q3"]);
  });

  it("re-running against its own previous output adds nothing (idempotent)", () => {
    const bank = ["Q1", "Q2"];
    const firstRun = questionsToAdd(bank, []);
    const secondRun = questionsToAdd(bank, firstRun);
    expect(secondRun).toEqual([]);
  });
});
