import { requireAdminPage } from "@/lib/auth/middleware";
import { getExportSummary, listExportCategories } from "@/lib/db/export";
import ExportForm from "./ExportForm";

export const dynamic = "force-dynamic";

export default async function AdminExportPage() {
  await requireAdminPage("admin");

  const [categories, summary] = await Promise.all([
    listExportCategories(),
    getExportSummary(),
  ]);

  const stats = [
    { label: "Total teams", value: summary.total },
    { label: "Pending", value: summary.pending },
    { label: "Approved", value: summary.approved },
    { label: "Rejected", value: summary.rejected },
  ];

  return (
    <main className="mx-auto max-w-shell px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="font-display text-3xl text-chrome">REGISTRATION EXPORT</h1>
      <p className="mt-2 text-sm text-light-grey">
        Export team registrations and member rosters as a CSV spreadsheet.
      </p>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card-bento p-4">
            <dt className="text-xs font-semibold uppercase tracking-wider text-light-grey">
              {stat.label}
            </dt>
            <dd className="mt-1 font-display text-2xl text-off-white">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <ExportForm categories={categories} />
    </main>
  );
}
