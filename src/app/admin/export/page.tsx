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
    <main className="mx-auto max-w-shell px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="font-display text-3xl text-chrome">REGISTRATION EXPORT</h1>
      <p className="mt-2 text-sm text-light-grey">
        Export team registrations as a CSV spreadsheet (one row per member).
      </p>

      <ExportForm categories={categories} buckets={buckets} />
    </main>
  );
}
