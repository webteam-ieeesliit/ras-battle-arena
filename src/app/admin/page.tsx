import Link from "next/link";
import Icon from "@/components/admin/icons";
import PageHeader from "@/components/admin/PageHeader";
import { ADMIN_SECTIONS } from "@/components/admin/sections";
import { hasRole, PAYMENT_ROLES, requireAdminPage } from "@/lib/auth/middleware";
import { getTeamCounts } from "@/lib/db/admin-teams";
import { listEmails } from "@/lib/db/email-log";
import { countPayments } from "@/lib/db/payments";
import type { IconName } from "@/components/admin/icons";

export const dynamic = "force-dynamic";

const ICONS: Record<string, IconName> = {
  "/admin/teams": "teams",
  "/admin/payments": "payments",
  "/admin/export": "export",
  "/admin/emails": "emails",
  "/admin/draw": "draw",
  "/admin/results": "results",
  "/admin/competitions": "competitions",
  "/admin/schedule": "schedule",
  "/admin/sponsors": "sponsors",
  "/admin/committee": "committee",
  "/admin/settings": "settings",
};

const BLURBS: Record<string, string> = {
  "/admin/teams": "Review and approve registrations",
  "/admin/payments": "Verify University payment slips",
  "/admin/export": "Download registrations as CSV",
  "/admin/emails": "Sent and failed team emails",
  "/admin/draw": "Draw the bracket",
  "/admin/results": "Enter and publish results",
  "/admin/competitions": "Competition details and dates",
  "/admin/schedule": "Schedule dates",
  "/admin/sponsors": "Sponsor logos and tiers",
  "/admin/committee": "Committee members",
  "/admin/settings": "Site settings",
};

export default async function AdminHome() {
  // Every role may open the panel; each sees only the sections it may use.
  const session = await requireAdminPage("finance");
  // Settings stays in the side menu; the dashboard cards leave it out.
  const sections = ADMIN_SECTIONS.filter((s) => s.href !== "/admin/settings" && hasRole(session, s.role));

  const canReviewTeams = hasRole(session, "admin");
  const canCheckPayments = hasRole(session, PAYMENT_ROLES);
  const [teams, payments, failedEmails] = await Promise.all([
    canReviewTeams ? getTeamCounts(null) : null,
    canCheckPayments ? countPayments() : null,
    canReviewTeams ? listEmails("failed") : null,
  ]);

  const stats = [
    teams && { label: "Teams waiting", value: teams.pending, note: `${teams.total} registered in total`, href: "/admin/teams?status=pending" },
    teams && { label: "Approved teams", value: teams.approved, note: `${teams.rejected} rejected`, href: "/admin/teams?status=approved" },
    payments && { label: "Slips to check", value: payments.pending, note: `${payments.verified} verified`, href: "/admin/payments?status=pending" },
    failedEmails && { label: "Failed emails", value: failedEmails.length, note: "Can be sent again", href: "/admin/emails?status=failed" },
  ].filter((s): s is { label: string; value: number; note: string; href: string } => Boolean(s));

  return (
    <div>
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description={`Welcome ${session.email} (${session.role})`}
      />

      {stats.length > 0 && (
        <div className="adm-grid adm-grid--stats">
          {stats.map((stat) => (
            <Link key={stat.label} href={stat.href} className="adm-card adm-stat">
              <div className="adm-stat-label">{stat.label}</div>
              <div className="adm-stat-value">{stat.value}</div>
              <div className="adm-stat-note">{stat.note}</div>
            </Link>
          ))}
        </div>
      )}

      <h2 className="adm-section-title">Sections</h2>
      <div className="adm-grid adm-grid--links">
        {sections.map((s) => (
          <Link key={s.href} href={s.href} className="adm-card adm-link-card">
            <span className="adm-link-icon">
              <Icon name={ICONS[s.href] ?? "dashboard"} />
            </span>
            <span>
              <span className="adm-link-name">{s.label}</span>
              <span className="adm-link-sub">
                {BLURBS[s.href] ?? ""}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
