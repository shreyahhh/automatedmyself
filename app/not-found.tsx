import Link from "next/link";
import { Compass } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center">
      <EmptyState
        icon={Compass}
        title="Page not found"
        description="That page doesn't exist, or whatever it was pointing to has been removed."
        action={
          <Link href="/">
            <Button size="sm">Back to dashboard</Button>
          </Link>
        }
      />
    </div>
  );
}
