import { NextResponse } from "next/server";
import { getDashboardData } from "@/lib/dashboard/summary";
import { buildWeeklyDigest } from "@/lib/digest/weekly";
import { getSettings } from "@/lib/settings";
import { getProfile } from "@/lib/profile";
import { createGmailDraft } from "@/lib/google/gmail";

export async function POST() {
  const [data, settings, profile] = [await getDashboardData(), await getSettings(), getProfile()];
  const { subject, body } = buildWeeklyDigest(data);

  let draftCreated = false;
  let error: string | null = null;

  if (!settings.mockMode) {
    if (!profile.email) {
      error = "No email set in your Profile yet — add one to save this as a Gmail draft.";
    } else {
      try {
        await createGmailDraft(profile.email, subject, body);
        draftCreated = true;
      } catch (err) {
        error = (err as Error).message;
      }
    }
  }

  return NextResponse.json({ subject, body, draftCreated, mockMode: settings.mockMode, error });
}
