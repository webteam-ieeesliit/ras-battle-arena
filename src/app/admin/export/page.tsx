import PageHeader from "@/components/admin/PageHeader";
import { requireAdminPage } from "@/lib/auth/middleware";
import { getExportCountBuckets, listExportCategories } from "@/lib/db/export";
import ExportForm from "./ExportForm";

export const dynamic = "force-dynamic";

export default async function AdminExportPage() {
  await requireAdminPage("admin");

  const [categories, buckets] = await Promise.all([
    listExportCategories(),
    getExportCountBuckets(),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="Registrations"
        title="Export"
        description="Export team registrations as a CSV spreadsheet (one row per member)."
      />
      <ExportForm categories={categories} buckets={buckets} />
    </div>
  );
}
