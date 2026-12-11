import { Settings } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { SettingsForm } from "@/components/settings/settings-form";
import { PageHeader } from "@/components/ui/page-header";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await getSettings();
  return (
    <div className="flex flex-col gap-4">
      <PageHeader icon={Settings} title="Settings" />
      <SettingsForm initial={settings} />
    </div>
  );
}
