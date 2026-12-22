import { requireAdminPage, type AdminRole } from "@/lib/auth/middleware";
import PageHeader from "./PageHeader";

/** Stand-in for a screen not built yet. Replace the whole page in your task. */
export default async function Placeholder({
  title,
  role,
}: {
  title: string;
  /** The task number stays on the callers for the team; it is not shown to organizers. */
  task?: string;
  role: AdminRole;
}) {
  await requireAdminPage(role);
  return (
    <div>
      <PageHeader title={title} />
      <div className="adm-card adm-empty">
        <strong>Coming soon...</strong>
      </div>
    </div>
  );
}
