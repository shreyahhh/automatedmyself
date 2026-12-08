import { getProfile, getJobPreferences, getStories, getResume, isUsingSampleProfile } from "@/lib/profile";
import { ProfileEditor } from "@/components/profile/profile-editor";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const [profile, preferences, stories, resume] = await Promise.all([
    getProfile(),
    getJobPreferences(),
    getStories(),
    getResume(),
  ]);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">Profile</h1>
      <ProfileEditor
        profile={profile}
        preferences={preferences}
        stories={stories}
        resume={resume}
        isSample={isUsingSampleProfile()}
      />
    </div>
  );
}
