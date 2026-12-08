import { CalendarList } from "@/components/calendar/calendar-list";

export const dynamic = "force-dynamic";

export default function CalendarPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Calendar</h1>
      <p className="text-sm text-muted-foreground">Today and the next 7 days. Interviews are highlighted and linked to their job.</p>
      <CalendarList />
    </div>
  );
}
