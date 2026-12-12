"use client";

import { useEffect, useState, useCallback } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { GeneratedItem } from "@/components/kit/generated-item";
import { STANDARD_QUESTIONS } from "@/lib/kit/questions";
import type { generatedContent } from "@/lib/db/schema";

type ContentRow = typeof generatedContent.$inferSelect & { referencedBullets?: string[] };
type Tone = "concise" | "warm" | "formal";

export function ApplicationKit({ jobId }: { jobId: string }) {
  const [items, setItems] = useState<ContentRow[]>([]);
  const [tone, setTone] = useState<Tone>("concise");
  const [soundLikeMe, setSoundLikeMe] = useState(false);
  const [customQuestions, setCustomQuestions] = useState<string[]>([]);
  const [newQuestion, setNewQuestion] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/kit/${jobId}`);
    const data = await res.json();
    setItems(data.items);
    const askedBefore = Array.from(
      new Set((data.items as ContentRow[]).filter((i) => i.kind === "custom_qa" && i.question).map((i) => i.question as string))
    );
    setCustomQuestions((prev) => Array.from(new Set([...prev, ...askedBefore])));
  }, [jobId]);

  useEffect(() => {
    load();
  }, [load]);

  function versionsFor(kind: ContentRow["kind"], question: string | null) {
    return items
      .filter((i) => i.kind === kind && (i.question ?? null) === question)
      .sort((a, b) => b.version - a.version);
  }

  function addCustomQuestion() {
    const q = newQuestion.trim();
    if (!q) return;
    setCustomQuestions((prev) => (prev.includes(q) ? prev : [...prev, q]));
    setNewQuestion("");
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-4">
        <CardTitle>Application kit</CardTitle>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input type="checkbox" checked={soundLikeMe} onChange={(e) => setSoundLikeMe(e.target.checked)} />
            Sound like me (use approved drafts as examples)
          </label>
          <div className="flex items-center gap-2">
            <Label htmlFor="kit-tone" className="text-xs text-muted-foreground">
              Tone
            </Label>
            <Select id="kit-tone" className="w-32" value={tone} onChange={(e) => setTone(e.target.value as Tone)}>
              <option value="concise">Concise</option>
              <option value="warm">Warm</option>
              <option value="formal">Formal</option>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="cover-letter">
          <TabsList>
            <TabsTrigger value="cover-letter">Cover letter</TabsTrigger>
            <TabsTrigger value="answers">Screening answers</TabsTrigger>
            <TabsTrigger value="custom">Custom Q&A</TabsTrigger>
            <TabsTrigger value="cold-email">Cold email</TabsTrigger>
          </TabsList>

          <TabsContent value="cover-letter">
            <GeneratedItem
              jobId={jobId}
              kind="cover_letter"
              label="Cover letter"
              items={versionsFor("cover_letter", null)}
              tone={tone}
              soundLikeMe={soundLikeMe}
              onChanged={load}
              enableHotkeys
            />
          </TabsContent>

          <TabsContent value="answers">
            <div className="flex flex-col gap-3">
              {STANDARD_QUESTIONS.map((q) => (
                <GeneratedItem
                  key={q.id}
                  jobId={jobId}
                  kind="answer"
                  questionId={q.id}
                  question={q.text}
                  label={q.text}
                  items={versionsFor("answer", q.text)}
                  factual={q.factual}
                  allowReuse={!q.factual}
                  tone={tone}
                  soundLikeMe={soundLikeMe}
                  onChanged={load}
                />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="custom">
            <div className="flex flex-col gap-3">
              <div className="flex gap-2">
                <Input
                  placeholder="Paste a question from the application form"
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                />
                <Button size="sm" onClick={addCustomQuestion}>
                  Add
                </Button>
              </div>
              {customQuestions.map((q) => (
                <GeneratedItem
                  key={q}
                  jobId={jobId}
                  kind="custom_qa"
                  question={q}
                  label={q}
                  items={versionsFor("custom_qa", q)}
                  tone={tone}
                  soundLikeMe={soundLikeMe}
                  onChanged={load}
                />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="cold-email">
            <GeneratedItem
              jobId={jobId}
              kind="cold_email"
              label="Cold email / LinkedIn note"
              items={versionsFor("cold_email", null)}
              tone={tone}
              soundLikeMe={soundLikeMe}
              onChanged={load}
              enableHotkeys
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
