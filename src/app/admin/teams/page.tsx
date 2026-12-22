import Link from "next/link";
import { requireAdminPage } from "@/lib/auth/middleware";
import { getTeamCounts, listCategories, listTeams } from "@/lib/db/admin-teams";
import Icon from "@/components/admin/icons";
import PageHeader from "@/components/admin/PageHeader";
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

  const exportParams = new URLSearchParams();
  if (selectedCategory) exportParams.set("category", selectedCategory);
  if (selectedStatus) exportParams.set("status", selectedStatus);
  const exportHref = `/admin/api/export-csv${exportParams.size ? `?${exportParams}` : ""}`;

  return (
    <div>
      <PageHeader
        eyebrow="Registrations"
        title="Teams"
        description="Review registered teams, inspect member details, and approve or reject entries."
        actions={
          <>
            {/* A plain download link: the route checks the role and records the export. */}
            <a href={exportHref} className="adm-btn">
              <Icon name="export" size={16} />
              Export CSV
            </a>
          </>
        }
      />

      <section aria-label="Filters" className="adm-toolbar">
        <div className="adm-actions">
          <span className="adm-seg-label">Category</span>
          <div className="adm-seg">
            <Link
              href={buildFilterHref(null, selectedStatus)}
              aria-current={selectedCategory === null ? "page" : undefined}
            >
              All
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={buildFilterHref(cat.slug, selectedStatus)}
                aria-current={selectedCategory === cat.slug ? "page" : undefined}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
        <div className="adm-actions">
          <span className="adm-seg-label">Status</span>
          <div className="adm-seg">
            <Link
              href={buildFilterHref(selectedCategory, null)}
              aria-current={selectedStatus === null ? "page" : undefined}
            >
              All<span className="adm-count">{counts.total}</span>
            </Link>
            {TEAM_STATUSES.map((st) => (
              <Link
                key={st}
                href={buildFilterHref(selectedCategory, st)}
                aria-current={selectedStatus === st ? "page" : undefined}
              >
                {st}
                <span className="adm-count">{statusCounts[st]}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {teams.length === 0 ? (
        <div className="adm-card adm-empty">
          <strong>No teams match these filters.</strong>
          <span>Try clearing a filter to see other registrations.</span>
        </div>
      ) : (
        <>
          {/* Phone: one card per team */}
          <ul className="adm-cards adm-only-mobile">
            {teams.map((team) => {
              const org = team.form_type === "school" ? team.school_name : team.university;
              return (
                <li key={team.id} className="adm-card adm-row-card">
                  <div className="adm-row-card-top">
                    <div>
                      <Link href={`/admin/teams/${team.id}`} className="adm-cell-strong">
                        {team.team_name}
                      </Link>
                      <span className="adm-cell-sub">
                        {team.category_name}
                        {org ? ` · ${org}` : ""}
                      </span>
                    </div>
                    <StatusBadge status={team.status} />
                  </div>
                  {team.form_type === "university" && (
                    <div className="adm-row-card-meta">
                      <span>Payment</span>
                      <PaymentBadge status={team.payment_status} />
                    </div>
                  )}
                  <div className="adm-row-card-meta">
                    <span>
                      {team.member_count} {team.member_count === 1 ? "member" : "members"} · {formatDate(team.created_at)}
                    </span>
                    <Link href={`/admin/teams/${team.id}`} className="adm-btn adm-btn--sm">
                      Review
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Desktop: table */}
          <div className="adm-table-wrap adm-hide-mobile">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Team</th>
                  <th>Category</th>
                  <th>School / University</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th>Registered</th>
                  <th className="adm-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {teams.map((team) => {
                  const org = team.form_type === "school" ? team.school_name : team.university;
                  return (
                    <tr key={team.id}>
                      <td className="adm-cell-strong">
                        <Link href={`/admin/teams/${team.id}`}>{team.team_name}</Link>
                        <span className="adm-cell-sub">
                          {team.member_count} {team.member_count === 1 ? "member" : "members"}
                        </span>
                      </td>
                      <td>{team.category_name}</td>
                      <td>{org ?? "—"}</td>
                      <td>
                        <StatusBadge status={team.status} />
                      </td>
                      <td>
                        {team.form_type === "university" ? (
                          <PaymentBadge status={team.payment_status} />
                        ) : (
                          <span className="adm-muted">Not required</span>
                        )}
                      </td>
                      <td>{formatDate(team.created_at)}</td>
                      <td className="adm-right">
                        <Link href={`/admin/teams/${team.id}`} className="adm-btn adm-btn--sm">
                          Review
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="adm-table-foot">
              Showing {teams.length} of {counts.total} teams
            </div>
          </div>
        </>
      )}
    </div>
  );
}
