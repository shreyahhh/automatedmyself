import { UserCircle } from "lucide-react";
import { getProfile, getJobPreferences, getStories, getResume, isUsingSampleProfile } from "@/lib/profile";
import { ProfileEditor } from "@/components/profile/profile-editor";
import { PageHeader } from "@/components/ui/page-header";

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
      <PageHeader icon={UserCircle} title="Profile" />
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
