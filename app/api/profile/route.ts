import { NextResponse } from "next/server";
import {
  getProfile,
  getJobPreferences,
  getStories,
  getResume,
  isUsingSampleProfile,
  saveProfile,
  saveJobPreferences,
  saveStories,
  saveResumeMarkdown,
} from "@/lib/profile";

export async function GET() {
  const [profile, preferences, stories, resume] = await Promise.all([
    getProfile(),
    getJobPreferences(),
    getStories(),
    getResume(),
  ]);
  return NextResponse.json({ profile, preferences, stories, resume, isSample: isUsingSampleProfile() });
}

export async function PUT(req: Request) {
  const body = await req.json();
  if (body.profile) saveProfile(body.profile);
  if (body.preferences) saveJobPreferences(body.preferences);
  if (typeof body.stories === "string") saveStories(body.stories);
  if (typeof body.resume === "string") saveResumeMarkdown(body.resume);
  return NextResponse.json({ ok: true });
}
