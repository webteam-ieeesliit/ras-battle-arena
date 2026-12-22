import Link from "next/link";
import { z } from "zod";
import { requireAdminPage } from "@/lib/auth/middleware";
import { countSentLastHour, EMAIL_STATUSES, listEmails, type EmailStatus } from "@/lib/db/email-log";
import { hourlyLimit } from "@/lib/email/limit";
import type { TeamEmail } from "@/lib/email/notify";
import Icon from "@/components/admin/icons";
import PageHeader from "@/components/admin/PageHeader";
import ResendButton from "./ResendButton";

export const dynamic = "force-dynamic";

const KINDS: Record<TeamEmail, string> = {
  registration_received: "Registration received",
  team_approved: "Approved",
  team_rejected: "Rejected",
  payment_rejected: "Payment slip rejected",
};

const STATUS_STYLES: Record<EmailStatus, string> = {
  queued: "text-light-grey",
  sent: "text-amber",
  failed: "text-orange",
};

const statusFilter = z.enum(EMAIL_STATUSES).nullable().catch(null);

const time = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export default async function AdminEmailsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdminPage("admin");

  const selected = statusFilter.parse((await searchParams).status ?? null);
  const [emails, sentLastHour] = await Promise.all([listEmails(selected), countSentLastHour()]);
  const limit = hourlyLimit();

  return (
    <div>
      <PageHeader
        eyebrow="Registrations"
        title="Emails"
        description="The latest 200 team emails. Failed and queued emails can be sent again."
      />

      {sentLastHour >= limit * 0.75 && (
        <p role="alert" className="adm-alert">
          <Icon name="alert" size={16} />
          <span>
            {sentLastHour} of {limit} emails allowed per hour were sent in the last hour.
            {sentLastHour >= limit ? " Sending is paused until the hour passes." : " This is unusually high."} If you did
            not expect this, open the Gmail Sent folder and check the account for unknown activity.
          </span>
        </p>
      )}

      <nav aria-label="Filter by status" className="adm-toolbar">
        <div className="adm-seg">
          {[null, ...EMAIL_STATUSES].map((status) => (
            <Link
              key={status ?? "all"}
              href={status ? `/admin/emails?status=${status}` : "/admin/emails"}
              aria-current={selected === status ? "page" : undefined}
            >
              {status ?? "All"}
            </Link>
          ))}
        </div>
      </nav>

      {emails.length === 0 ? (
        <div className="adm-card adm-empty">
          <strong>No emails to show.</strong>
          <span>Emails appear here once teams register.</span>
        </div>
      ) : (
        <>
          <ul className="adm-cards adm-only-mobile">
            {emails.map((email) => (
              <li key={email.id} className="adm-card adm-row-card">
                <div className="adm-row-card-top">
                  <div>
                    <span className="adm-cell-strong">{email.team_name}</span>
                    <span className="adm-cell-sub">
                      {KINDS[email.kind]} · {time.format(email.sent_at ?? email.created_at)}
                    </span>
                  </div>
                  <span className={`adm-badge ${STATUS_STYLES[email.status]}`}>{email.status}</span>
                </div>
                {email.error && <p className="adm-error">{email.error}</p>}
                {email.status !== "sent" && (
                  <div className="adm-row-card-meta">
                    <span />
                    <ResendButton emailId={email.id} teamName={email.team_name} />
                  </div>
                )}
              </li>
            ))}
          </ul>

          <div className="adm-table-wrap adm-hide-mobile">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Team</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Time</th>
                  <th className="adm-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {emails.map((email) => (
                  <tr key={email.id}>
                    <td className="adm-cell-strong">
                      {email.team_name}
                      {email.error && <span className="adm-cell-sub adm-error">{email.error}</span>}
                    </td>
                    <td>{KINDS[email.kind]}</td>
                    <td>
                      <span className={`adm-badge ${STATUS_STYLES[email.status]}`}>{email.status}</span>
                    </td>
                    <td>{time.format(email.sent_at ?? email.created_at)}</td>
                    <td className="adm-right">
                      {email.status !== "sent" ? (
                        <ResendButton emailId={email.id} teamName={email.team_name} />
                      ) : (
                        <span className="adm-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="adm-table-foot">Showing {emails.length} emails</div>
          </div>
        </>
      )}
    </div>
  );
}
