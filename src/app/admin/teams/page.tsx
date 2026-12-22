import Link from "next/link";
import { requireAdminPage } from "@/lib/auth/middleware";
import { getTeamCounts, listCategories, listTeams } from "@/lib/db/admin-teams";
import PaymentBadge from "../payments/PaymentBadge";
import StatusBadge from "./StatusBadge";
import {
  TEAM_STATUSES,
  parseCategoryFilter,
  parseStatusFilter,
  type TeamStatus,
} from "./validation";

export const dynamic = "force-dynamic";

function buildFilterHref(category: string | null, status: TeamStatus | null): string {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (status) params.set("status", status);
  const qs = params.toString();
  return qs ? `/admin/teams?${qs}` : "/admin/teams";
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export default async function AdminTeamsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; status?: string }>;
}) {
  await requireAdminPage("admin");

  const [rawParams, categories] = await Promise.all([searchParams, listCategories()]);
  const selectedCategory = parseCategoryFilter(
    rawParams.category,
    categories.map((c) => c.slug)
  );
  const selectedStatus = parseStatusFilter(rawParams.status);

  const [counts, teams] = await Promise.all([
    getTeamCounts(selectedCategory),
    listTeams({ categorySlug: selectedCategory, status: selectedStatus }),
  ]);

  const statusCounts: Record<TeamStatus, number> = {
    pending: counts.pending,
    approved: counts.approved,
    rejected: counts.rejected,
  };

  return (
    <main className="mx-auto max-w-shell px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-chrome">TEAM APPROVAL QUEUE</h1>
          <p className="mt-2 text-sm text-light-grey">
            Review registered teams, inspect member details, and approve or reject entries.
          </p>
        </div>
        <p className="text-sm text-light-grey">
          Showing <span className="font-semibold text-off-white">{teams.length}</span> of{" "}
          <span className="font-semibold text-off-white">{counts.total}</span> teams
        </p>
      </div>

      {/* Filters */}
      <section aria-label="Filters" className="mt-6 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-light-grey">
            Category:
          </span>
          <Link
            href={buildFilterHref(null, selectedStatus)}
            className={`rounded-full border px-3 py-1 text-sm font-medium transition ${
              selectedCategory === null
                ? "border-orange bg-orange/20 text-off-white"
                : "border-white/15 bg-white/5 text-light-grey hover:border-white/30 hover:text-off-white"
            }`}
          >
            All categories
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={buildFilterHref(cat.slug, selectedStatus)}
              className={`rounded-full border px-3 py-1 text-sm font-medium transition ${
                selectedCategory === cat.slug
                  ? "border-orange bg-orange/20 text-off-white"
                  : "border-white/15 bg-white/5 text-light-grey hover:border-white/30 hover:text-off-white"
              }`}
            >
              {cat.name}
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-light-grey">
            Status:
          </span>
          <Link
            href={buildFilterHref(selectedCategory, null)}
            className={`rounded-full border px-3 py-1 text-sm font-medium transition ${
              selectedStatus === null
                ? "border-orange bg-orange/20 text-off-white"
                : "border-white/15 bg-white/5 text-light-grey hover:border-white/30 hover:text-off-white"
            }`}
          >
            All ({counts.total})
          </Link>
          {TEAM_STATUSES.map((st) => (
            <Link
              key={st}
              href={buildFilterHref(selectedCategory, st)}
              className={`rounded-full border px-3 py-1 text-sm font-medium capitalize transition ${
                selectedStatus === st
                  ? "border-orange bg-orange/20 text-off-white"
                  : "border-white/15 bg-white/5 text-light-grey hover:border-white/30 hover:text-off-white"
              }`}
            >
              {st} ({statusCounts[st]})
            </Link>
          ))}
        </div>
      </section>

      {/* Queue list */}
      {teams.length === 0 ? (
        <div className="card-bento mt-8 p-8 text-center">
          <p className="text-base font-semibold text-off-white">No teams match these filters.</p>
          <p className="mt-1 text-sm text-light-grey">
            Try clearing a filter to see other registrations.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile cards */}
          <ul className="mt-6 space-y-3 md:hidden">
            {teams.map((team) => {
              const org = team.form_type === "school" ? team.school_name : team.university;
              return (
                <li key={team.id} className="card-bento p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        href={`/admin/teams/${team.id}`}
                        className="text-base font-semibold text-off-white hover:text-orange"
                      >
                        {team.team_name}
                      </Link>
                      <p className="mt-0.5 text-sm text-light-grey">
                        {team.category_name}
                        {org ? ` · ${org}` : ""}
                      </p>
                    </div>
                    <StatusBadge status={team.status} />
                  </div>
                  {team.form_type === "university" && (
                    <div className="mt-2">
                      <PaymentBadge status={team.payment_status} />
                    </div>
                  )}
                  <div className="mt-3 flex items-center justify-between text-xs text-light-grey">
                    <span>
                      {team.member_count} {team.member_count === 1 ? "member" : "members"} ·{" "}
                      {formatDate(team.created_at)}
                    </span>
                    <Link
                      href={`/admin/teams/${team.id}`}
                      className="font-semibold text-orange hover:underline"
                    >
                      Review →
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Desktop table */}
          <div className="card-bento mt-6 hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-light-grey">
                <tr>
                  <th className="px-5 py-3.5">Team</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">School / University</th>
                  <th className="px-5 py-3.5">Members</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5">Registered</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {teams.map((team) => {
                  const org = team.form_type === "school" ? team.school_name : team.university;
                  return (
                    <tr key={team.id} className="hover:bg-white/[0.03]">
                      <td className="px-5 py-4 font-semibold text-off-white">
                        <Link href={`/admin/teams/${team.id}`} className="hover:text-orange">
                          {team.team_name}
                        </Link>
                      </td>
                      <td className="px-5 py-4 text-light-grey">{team.category_name}</td>
                      <td className="px-5 py-4 text-light-grey">{org ?? "—"}</td>
                      <td className="px-5 py-4 text-light-grey">{team.member_count}</td>
                      <td className="px-5 py-4">
                        <StatusBadge status={team.status} />
                      </td>
                      <td className="px-5 py-4">
                        {team.form_type === "university" ? (
                          <PaymentBadge status={team.payment_status} />
                        ) : (
                          <span className="text-xs text-light-grey">Not required</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-light-grey">{formatDate(team.created_at)}</td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/admin/teams/${team.id}`}
                          className="font-semibold text-orange hover:underline"
                        >
                          Review →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
