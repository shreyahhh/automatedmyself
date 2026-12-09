import { hasValidSession, pinConfigured } from "@/lib/documents/session";
import { PinGate } from "@/components/documents/pin-gate";
import { DocumentsManager } from "@/components/documents/documents-manager";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const unlocked = await hasValidSession();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Documents</h1>
      <p className="text-sm text-muted-foreground">
        Identity cards, marksheets, and anything else you need on hand — stored in a private Supabase bucket, never
        checked into git.
      </p>
      {!pinConfigured() ? (
        <p className="text-sm text-muted-foreground">
          Set <code className="rounded bg-muted px-1 py-0.5">DOCUMENTS_PIN</code> in your <code className="rounded bg-muted px-1 py-0.5">.env</code> to use this page — see SETUP.md.
        </p>
      ) : unlocked ? (
        <DocumentsManager />
      ) : (
        <PinGate />
      )}
    </div>
  );
}
