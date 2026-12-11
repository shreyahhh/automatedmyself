import { FolderLock, Settings } from "lucide-react";
import { hasValidSession, pinConfigured } from "@/lib/documents/session";
import { PinGate } from "@/components/documents/pin-gate";
import { DocumentsManager } from "@/components/documents/documents-manager";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const unlocked = await hasValidSession();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={FolderLock}
        title="Documents"
        description="Identity cards, marksheets, and anything else you need on hand — stored in a private Supabase bucket, never checked into git."
      />
      {!pinConfigured() ? (
        <EmptyState
          icon={Settings}
          title="Setup required"
          description={
            <>
              Set <code className="rounded bg-muted px-1 py-0.5">DOCUMENTS_PIN</code> in your{" "}
              <code className="rounded bg-muted px-1 py-0.5">.env</code> to use this page — see SETUP.md §5.
            </>
          }
        />
      ) : unlocked ? (
        <DocumentsManager />
      ) : (
        <PinGate />
      )}
    </div>
  );
}
