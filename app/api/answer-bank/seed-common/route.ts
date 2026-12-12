import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { answerBank } from "@/lib/db/schema";
import { loadQuestionBank, questionsToAdd } from "@/lib/answers/questionBank";
import { nowIso } from "@/lib/time";

/** Adds every question from data/question_bank.yaml not already present (matched case-insensitively,
 * whitespace-trimmed) as a blank answer for the user to fill in — never overwrites or duplicates
 * an existing entry, so this is safe to click again after editing the yaml file. */
export async function POST() {
  const bank = loadQuestionBank();
  const existing = await db.select({ question: answerBank.question }).from(answerBank);
  const toAdd = questionsToAdd(bank, existing.map((e) => e.question));
  const now = nowIso();

  if (toAdd.length > 0) {
    await db.insert(answerBank).values(
      toAdd.map((question) => ({
        id: randomUUID(),
        question,
        answer: "",
        sourceJobId: null,
        approved: false,
        createdAt: now,
      }))
    );
  }

  return NextResponse.json({ added: toAdd.length, skipped: bank.length - toAdd.length });
}
