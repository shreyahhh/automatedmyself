import { PostStudio } from "@/components/posts/post-studio";

export const dynamic = "force-dynamic";

export default function PostsPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Post studio</h1>
      <p className="text-sm text-muted-foreground">
        Drafts only — nothing is posted automatically. &quot;Open X compose&quot; just pre-fills the text box; you click Post yourself.
      </p>
      <PostStudio />
    </div>
  );
}
