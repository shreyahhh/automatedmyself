import { Mail } from "lucide-react";
import { EmailList } from "@/components/email/email-list";
import { PageHeader } from "@/components/ui/page-header";

export const dynamic = "force-dynamic";

export default function EmailPage() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={Mail}
        title="Email"
        description="Top priority emails, ranked deterministically. Newsletters and promotions are hidden automatically. Nothing is ever sent — only drafted."
      />
      <EmailList />
    </div>
  );
}
