"use client";

import { useEffect, useState, useCallback } from "react";
import { BookMarked } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonList } from "@/components/ui/skeleton";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import type { answerBank } from "@/lib/db/schema";

type AnswerRow = typeof answerBank.$inferSelect;

export function AnswerBankList() {
  const { toast } = useToast();
  const [items, setItems] = useState<AnswerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Record<string, string>>({});
  const [newQ, setNewQ] = useState("");
  const [newA, setNewA] = useState("");
  const [pendingDelete, setPendingDelete] = useState<AnswerRow | null>(null);
  const [loadingCommon, setLoadingCommon] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/answer-bank");
    const data = await res.json();
    setItems(data.items);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function loadCommonQuestions() {
    setLoadingCommon(true);
    const res = await fetch("/api/answer-bank/seed-common", { method: "POST" });
    const data = await res.json();
    toast(data.added > 0 ? `Added ${data.added} question(s) — fill in your answers below` : "You already have every common question");
    setLoadingCommon(false);
    await load();
  }

  async function save(id: string, question: string) {
    const answer = editing[id];
    if (answer === undefined) return;
    await fetch("/api/answer-bank", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, question, answer }),
    });
    toast("Saved");
    await load();
  }

  async function remove(id: string) {
    await fetch("/api/answer-bank", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setPendingDelete(null);
    toast("Answer deleted");
    await load();
  }

  async function addNew() {
    if (!newQ.trim() || !newA.trim()) return;
    await fetch("/api/answer-bank", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: newQ, answer: newA }),
    });
    setNewQ("");
    setNewA("");
    toast("Added to Answer Bank");
    await load();
  }

  // Unanswered questions (e.g. just loaded from the common question bank) float to the top —
  // those are the ones that actually need your attention right now.
  const sorted = [...items].sort((a, b) => Number(a.answer.trim() !== "") - Number(b.answer.trim() !== ""));

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-4">
          <CardTitle>Add an answer</CardTitle>
          <Button size="sm" variant="outline" onClick={loadCommonQuestions} disabled={loadingCommon}>
            {loadingCommon ? "Loading…" : "Load common questions"}
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Label htmlFor="new-question" className="text-xs">
            Question
          </Label>
          <Input id="new-question" value={newQ} onChange={(e) => setNewQ(e.target.value)} placeholder="e.g. Tell us about yourself" />
          <Label htmlFor="new-answer" className="text-xs">
            Answer
          </Label>
          <Textarea id="new-answer" rows={3} value={newA} onChange={(e) => setNewA(e.target.value)} />
          <Button size="sm" className="w-fit" onClick={addNew}>
            Add
          </Button>
        </CardContent>
      </Card>

      {loading ? (
        <SkeletonList rows={3} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={BookMarked}
          title="No answers yet"
          description={'Click "Load common questions" above for a ready-made starter set, or approve a generated answer on a job page.'}
        />
      ) : (
        sorted.map((item) => (
          <Card key={item.id}>
            <CardHeader className="flex-row items-center justify-between gap-2">
              <CardTitle className="text-sm">{item.question}</CardTitle>
              {item.answer.trim() === "" && <Badge variant="warning">Needs an answer</Badge>}
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Label htmlFor={`answer-${item.id}`} className="sr-only">
                Answer to &quot;{item.question}&quot;
              </Label>
              <Textarea
                id={`answer-${item.id}`}
                rows={3}
                defaultValue={item.answer}
                onChange={(e) => setEditing((prev) => ({ ...prev, [item.id]: e.target.value }))}
              />
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => save(item.id, item.question)}>
                  Save
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setPendingDelete(item)}>
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        ))
      )}

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Delete this answer?"
        description={pendingDelete ? `"${pendingDelete.question}" will be removed from the Answer Bank. This can't be undone.` : undefined}
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button size="sm" variant="destructive" onClick={() => pendingDelete && remove(pendingDelete.id)}>
              Delete
            </Button>
          </>
        }
      />
    </div>
  );
}
