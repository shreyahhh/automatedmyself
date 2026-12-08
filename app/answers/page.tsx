import { AnswerBankList } from "@/components/answers/answer-bank-list";

export const dynamic = "force-dynamic";

export default function AnswersPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Answer Bank</h1>
      <p className="text-sm text-muted-foreground">
        Approved answers from job pages land here automatically, and future generations can reuse them.
      </p>
      <AnswerBankList />
    </div>
  );
}
