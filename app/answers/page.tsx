import { BookMarked } from "lucide-react";
import { AnswerBankList } from "@/components/answers/answer-bank-list";
import { PageHeader } from "@/components/ui/page-header";

export const dynamic = "force-dynamic";

export default function AnswersPage() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={BookMarked}
        title="Answer Bank"
        description="Approved answers from job pages land here automatically, and future generations can reuse them."
      />
      <AnswerBankList />
    </div>
  );
}
