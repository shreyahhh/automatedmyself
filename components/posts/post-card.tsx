"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { findPillar } from "@/lib/posts/pillars";
import type { posts as postsTable } from "@/lib/db/schema";

type PostRow = typeof postsTable.$inferSelect;

export function PostCard({ post, onChanged }: { post: PostRow; onChanged: () => void }) {
  const { toast } = useToast();
  const [content, setContent] = useState(post.content);
  const [status, setStatus] = useState(post.status);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const pillar = findPillar(post.pillar);

  const firstPostText = post.format === "thread" ? (post.threadParts as string[] | null)?.[0] ?? content : content;
  const composeUrl = `https://x.com/intent/post?text=${encodeURIComponent(firstPostText.slice(0, 280))}`;

  async function saveContent() {
    if (content === post.content) return;
    await fetch(`/api/posts/${post.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    toast("Saved");
    onChanged();
  }

  async function changeStatus(next: string) {
    setStatus(next);
    await fetch(`/api/posts/${post.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    onChanged();
  }

  async function remove() {
    await fetch(`/api/posts/${post.id}`, { method: "DELETE" });
    setConfirmingDelete(false);
    toast("Post deleted");
    onChanged();
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="outline">{pillar?.label ?? post.pillar}</Badge>
          <Badge variant="secondary">{post.format}</Badge>
        </div>
        <Select aria-label="Post status" className="h-7 w-28 text-xs" value={status} onChange={(e) => changeStatus(e.target.value)}>
          <option value="Draft">Draft</option>
          <option value="Approved">Approved</option>
          <option value="Posted">Posted</option>
        </Select>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <Textarea
          aria-label="Post content"
          rows={post.format === "thread" ? 8 : 3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onBlur={saveContent}
        />
        {post.format === "single" && (
          <p className={`text-xs ${content.length > 280 ? "text-destructive" : "text-muted-foreground"}`}>{content.length}/280 characters</p>
        )}
        {post.format === "thread" && (
          <p className="text-xs text-muted-foreground">{(post.threadParts as string[] | null)?.length ?? 0} posts in thread</p>
        )}
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              navigator.clipboard.writeText(content);
              toast("Copied to clipboard");
            }}
          >
            Copy
          </Button>
          <a href={composeUrl} target="_blank" rel="noreferrer">
            <Button size="sm" variant="outline">
              Open X compose
            </Button>
          </a>
          <Button size="sm" variant="ghost" onClick={() => setConfirmingDelete(true)}>
            Delete
          </Button>
        </div>
      </CardContent>

      <Modal
        open={confirmingDelete}
        onClose={() => setConfirmingDelete(false)}
        title="Delete this post?"
        description="This draft will be removed for good. This can't be undone."
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setConfirmingDelete(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="destructive" onClick={remove}>
              Delete
            </Button>
          </>
        }
      />
    </Card>
  );
}
