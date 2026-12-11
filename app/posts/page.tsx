import { MessagesSquare } from "lucide-react";
import { PostStudio } from "@/components/posts/post-studio";
import { PageHeader } from "@/components/ui/page-header";

export const dynamic = "force-dynamic";

export default function PostsPage() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        icon={MessagesSquare}
        title="Post studio"
        description={'Drafts only — nothing is posted automatically. "Open X compose" just pre-fills the text box; you click Post yourself.'}
      />
      <PostStudio />
    </div>
  );
}
