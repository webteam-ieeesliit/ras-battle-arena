import PageHeader from "@/components/admin/PageHeader";
import { requireAdminPage } from "@/lib/auth/middleware";
import { readSiteSettings } from "@/lib/db/settings-admin";
import SettingsForm from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdminPage("editor");
  const settings = await readSiteSettings().catch(() => null);

  return (
    <div>
      <PageHeader title="Site settings" />
      {settings ? (
        <SettingsForm settings={settings} />
      ) : (
        <p className="adm-alert" role="alert">Could not load site settings. Reload the page to try again.</p>
      )}
    </div>
  );
}
