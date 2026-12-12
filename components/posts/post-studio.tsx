"use client";

import { useEffect, useState, useCallback } from "react";
import { MessagesSquare } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useHotkeys } from "@/lib/hooks/use-hotkeys";
import { PostCard } from "@/components/posts/post-card";
import { PILLARS } from "@/lib/posts/pillars";
import type { posts as postsTable } from "@/lib/db/schema";

type PostRow = typeof postsTable.$inferSelect;
type Format = "single" | "thread" | "build_update";

export function PostStudio() {
  const { toast } = useToast();
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [pillarId, setPillarId] = useState(PILLARS[0]!.id);
  const [format, setFormat] = useState<Format>("single");
  const [soundLikeMe, setSoundLikeMe] = useState(false);
  const [copyPrompt, setCopyPrompt] = useState<{ prompt: string; pillarId: string; format: Format } | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [status, setStatus] = useState("");
  const [filter, setFilter] = useState<"all" | "Draft" | "Approved" | "Posted">("all");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/posts");
    const data = await res.json();
    setPosts(data.posts);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function generate(mode: "generate" | "template") {
    setStatus("Working…");
    const res = await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pillarId, format, mode, soundLikeMe }),
    });
    const data = await res.json();
    if (data.mode === "copy-prompt") {
      setCopyPrompt(data);
      setStatus("Copy the prompt, run it elsewhere, then paste the result back.");
    } else if (data.post) {
      setStatus("");
      toast("Post created");
      setCopyPrompt(null);
      await load();
    } else {
      setStatus(data.error ?? "Something went wrong.");
    }
  }

  async function finalizePaste() {
    if (!copyPrompt) return;
    await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pillarId: copyPrompt.pillarId, format: copyPrompt.format, pastedText }),
    });
    setCopyPrompt(null);
    setPastedText("");
    setStatus("");
    toast("Saved");
    await load();
  }

  async function generateWeek() {
    setStatus("Generating a week of drafts…");
    await fetch("/api/posts/calendar", { method: "POST" });
    setStatus("");
    toast("This week's drafts generated");
    await load();
  }

  useHotkeys({ g: () => generate("generate") });

  const visible = filter === "all" ? posts : posts.filter((p) => p.status === filter);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Generate a post</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <Label htmlFor="post-pillar" className="text-xs">
              Pillar
            </Label>
            <Select id="post-pillar" className="w-56" value={pillarId} onChange={(e) => setPillarId(e.target.value)}>
              {PILLARS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="post-format" className="text-xs">
              Format
            </Label>
            <Select id="post-format" className="w-40" value={format} onChange={(e) => setFormat(e.target.value as Format)}>
              <option value="single">Single post</option>
              <option value="thread">Thread (4-7 posts)</option>
              <option value="build_update">Today&apos;s build update</option>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={soundLikeMe} onChange={(e) => setSoundLikeMe(e.target.checked)} />
            Sound like me (use approved posts as examples)
          </label>
          <Button size="sm" onClick={() => generate("generate")}>
            Generate
          </Button>
          <kbd className="hidden rounded border border-border px-1 py-0.5 text-[10px] text-muted-foreground sm:inline">g</kbd>
          <Button size="sm" variant="outline" onClick={() => generate("template")}>
            Use template
          </Button>
          <Button size="sm" variant="ghost" onClick={generateWeek}>
            Generate this week&apos;s calendar
          </Button>
          <span className="text-xs text-muted-foreground">{status}</span>
        </CardContent>
      </Card>

      {copyPrompt && (
        <Card>
          <CardContent className="flex flex-col gap-2 pt-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="post-copy-prompt" className="text-xs">
                Prompt to copy
              </Label>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(copyPrompt.prompt);
                  toast("Copied prompt to clipboard");
                }}
              >
                Copy prompt
              </Button>
            </div>
            <Textarea id="post-copy-prompt" rows={6} readOnly value={copyPrompt.prompt} />
            <Label htmlFor="post-pasted-text" className="text-xs">
              Paste the result back here
            </Label>
            <Textarea id="post-pasted-text" rows={4} value={pastedText} onChange={(e) => setPastedText(e.target.value)} />
            <Button size="sm" onClick={finalizePaste} disabled={!pastedText.trim()} className="w-fit">
              Save
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="flex items-center gap-2">
        <Label className="text-xs text-muted-foreground">Queue:</Label>
        {(["all", "Draft", "Approved", "Posted"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)}>
            {f}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title={posts.length === 0 ? "No posts yet" : "Nothing in this queue"}
          description={posts.length === 0 ? "Generate a draft above to get started." : "Try a different filter, or generate a new draft above."}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visible.map((p) => (
            <PostCard key={p.id} post={p} onChanged={load} />
          ))}
        </div>
      )}
    </div>
  );
}
