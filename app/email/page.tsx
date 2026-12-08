import { EmailList } from "@/components/email/email-list";

export const dynamic = "force-dynamic";

export default function EmailPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Email</h1>
      <p className="text-sm text-muted-foreground">
        Top priority emails, ranked deterministically. Newsletters and promotions are hidden automatically. Nothing is ever sent — only drafted.
      </p>
      <EmailList />
    </div>
  );
}
