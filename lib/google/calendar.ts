import { google } from "googleapis";
import { getAuthenticatedClient } from "./auth";
import { cachedCall } from "@/lib/cache/httpCache";

export interface GCalEvent {
  id: string;
  title: string;
  start: string; // ISO
  end: string; // ISO
}

export async function listUpcomingEvents(daysAhead = 7): Promise<GCalEvent[]> {
  const cached = await cachedCall<GCalEvent[]>(
    { cacheKey: `calendar:upcoming:${daysAhead}d`, source: "calendar" },
    async () => {
      const auth = getAuthenticatedClient();
      const calendar = google.calendar({ version: "v3", auth });

      const timeMin = new Date();
      timeMin.setHours(0, 0, 0, 0);
      const timeMax = new Date(timeMin.getTime() + daysAhead * 24 * 60 * 60 * 1000);

      const res = await calendar.events.list({
        calendarId: "primary",
        timeMin: timeMin.toISOString(),
        timeMax: timeMax.toISOString(),
        singleEvents: true,
        orderBy: "startTime",
        maxResults: 100,
      });

      return (res.data.items ?? []).map((e) => ({
        id: e.id ?? "",
        title: e.summary ?? "(no title)",
        start: e.start?.dateTime ?? e.start?.date ?? timeMin.toISOString(),
        end: e.end?.dateTime ?? e.end?.date ?? timeMax.toISOString(),
      }));
    }
  );
  return cached ?? [];
}
