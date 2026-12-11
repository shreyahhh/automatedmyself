"use client";

import { useEffect, useState, useCallback } from "react";
import { BookMarked } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/ui/empty-state";
import type { answerBank } from "@/lib/db/schema";

type AnswerRow = typeof answerBank.$inferSelect;

export function AnswerBankList() {
  const [items, setItems] = useState<AnswerRow[]>([]);
  const [editing, setEditing] = useState<Record<string, string>>({});
  const [newQ, setNewQ] = useState("");
  const [newA, setNewA] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/answer-bank");
    const data = await res.json();
    setItems(data.items);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function save(id: string, question: string) {
    const answer = editing[id];
    if (answer === undefined) return;
    await fetch("/api/answer-bank", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, question, answer }),
    });
    await load();
  }

  async function remove(id: string) {
    await fetch("/api/answer-bank", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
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
    await load();
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Add an answer</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Label className="text-xs">Question</Label>
          <Input value={newQ} onChange={(e) => setNewQ(e.target.value)} placeholder="e.g. Tell us about yourself" />
          <Label className="text-xs">Answer</Label>
          <Textarea rows={3} value={newA} onChange={(e) => setNewA(e.target.value)} />
          <Button size="sm" className="w-fit" onClick={addNew}>
            Add
          </Button>
        </CardContent>
      </Card>

      {items.length === 0 && (
        <EmptyState
          icon={BookMarked}
          title="No approved answers yet"
          description="Approve a generated answer on a job page and it'll show up here for reuse."
        />
      )}

      {items.map((item) => (
        <Card key={item.id}>
          <CardHeader>
            <CardTitle className="text-sm">{item.question}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Textarea
              rows={3}
              defaultValue={item.answer}
              onChange={(e) => setEditing((prev) => ({ ...prev, [item.id]: e.target.value }))}
            />
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => save(item.id, item.question)}>
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => remove(item.id)}>
                Delete
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
