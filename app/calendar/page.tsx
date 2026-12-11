import { CalendarDays } from "lucide-react";
import { CalendarList } from "@/components/calendar/calendar-list";
import { PageHeader } from "@/components/ui/page-header";

export const dynamic = "force-dynamic";

export default function CalendarPage() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader icon={CalendarDays} title="Calendar" description="Today and the next 7 days. Interviews are highlighted and linked to their job." />
      <CalendarList />
    </div>
  );
}
