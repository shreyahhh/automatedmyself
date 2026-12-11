"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FolderLock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonList } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { relativeTime } from "@/lib/time";
import { DOCUMENT_CATEGORIES, formatFileSize, validateDocumentUpload } from "@/lib/documents/validate";
import type { documents as documentsTable } from "@/lib/db/schema";

type DocumentRow = typeof documentsTable.$inferSelect;

export function DocumentsManager() {
  const router = useRouter();
  const { toast } = useToast();
  const [docs, setDocs] = useState<DocumentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>(DOCUMENT_CATEGORIES[0]);
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/documents");
    if (res.status === 401) {
      router.refresh(); // session expired/locked elsewhere — fall back to the PIN gate
      return;
    }
    const data = await res.json();
    setDocs(data.documents ?? []);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function upload(e: FormEvent) {
    e.preventDefault();
    if (!file) return;

    const validationError = validateDocumentUpload({ sizeBytes: file.size, mimeType: file.type, category });
    if (validationError) {
      setStatus(validationError);
      return;
    }

    setBusy(true);
    setStatus("Uploading…");
    const form = new FormData();
    form.append("file", file);
    form.append("category", category);
    if (notes) form.append("notes", notes);

    const res = await fetch("/api/documents", { method: "POST", body: form });
    const data = await res.json();
    if (res.ok) {
      setStatus("");
      toast("Uploaded");
      setFile(null);
      setNotes("");
      await load();
    } else {
      toast(data.error ?? "Upload failed", "error");
    }
    setBusy(false);
  }

  async function remove(id: string) {
    if (confirmingDelete !== id) {
      setConfirmingDelete(id);
      return;
    }
    setConfirmingDelete(null);
    await fetch(`/api/documents/${id}`, { method: "DELETE" });
    toast("Document deleted");
    await load();
  }

  async function lock() {
    await fetch("/api/documents/auth", { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-4">
          <CardTitle>Upload a document</CardTitle>
          <Button size="sm" variant="outline" onClick={lock}>
            Lock
          </Button>
        </CardHeader>
        <CardContent>
          <form onSubmit={upload} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <div className="flex flex-col gap-1">
              <Label htmlFor="doc-category">Category</Label>
              <Select id="doc-category" className="w-36" value={category} onChange={(e) => setCategory(e.target.value)}>
                {DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="doc-notes">Notes (optional)</Label>
              <Input id="doc-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Aadhaar, expires 2030" />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="doc-file">File (PDF or image, up to 20MB)</Label>
              <input
                id="doc-file"
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp,image/heic"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="text-sm text-foreground file:mr-2 file:rounded-md file:border file:border-border file:bg-secondary file:px-2 file:py-1 file:text-xs"
              />
            </div>
            <Button type="submit" disabled={!file || busy}>
              {busy ? "Uploading…" : "Upload"}
            </Button>
          </form>
          {status && (
            <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
              {status}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your documents ({docs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && <SkeletonList rows={3} />}
          {!loading && docs.length === 0 && <EmptyState icon={FolderLock} title="Nothing uploaded yet" />}
          <div className="flex flex-col divide-y divide-border">
            {docs.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{d.filename}</p>
                  <p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                    <Badge variant="outline">{d.category}</Badge>
                    <span>
                      {formatFileSize(d.sizeBytes)} · uploaded {relativeTime(d.uploadedAt)}
                      {d.notes ? ` · ${d.notes}` : ""}
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <a href={`/api/documents/${d.id}`}>
                    <Button size="sm" variant="outline">
                      Download
                    </Button>
                  </a>
                  <Button size="sm" variant={confirmingDelete === d.id ? "destructive" : "ghost"} onClick={() => remove(d.id)}>
                    {confirmingDelete === d.id ? "Confirm delete" : "Delete"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
