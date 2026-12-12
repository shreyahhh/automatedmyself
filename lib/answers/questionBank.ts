import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import { DATA_DIR } from "@/lib/config";

interface QuestionBankDoc {
  questions: string[];
}

let cache: string[] | null = null;

/** data/question_bank.yaml — user-editable, not code. See that file's own header comment. */
export function loadQuestionBank(): string[] {
  if (cache) return cache;
  const file = path.join(DATA_DIR, "question_bank.yaml");
  const doc = yaml.load(fs.readFileSync(file, "utf-8")) as QuestionBankDoc;
  cache = doc.questions ?? [];
  return cache;
}

/** Case-insensitive, whitespace-trimmed dedupe against what's already in the Answer Bank —
 * re-clicking "Load common questions" (or re-running it after editing the yaml) never creates
 * a duplicate of a question that's already there. */
export function questionsToAdd(bank: string[], existingQuestions: string[]): string[] {
  const existingNormalized = new Set(existingQuestions.map((q) => q.trim().toLowerCase()));
  return bank.filter((q) => !existingNormalized.has(q.trim().toLowerCase()));
}
