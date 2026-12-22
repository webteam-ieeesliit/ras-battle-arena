import Link from "next/link";
import { z } from "zod";
import { requireAdminPage } from "@/lib/auth/middleware";
import { countSentLastHour, EMAIL_STATUSES, listEmails, type EmailStatus } from "@/lib/db/email-log";
import { hourlyLimit } from "@/lib/email/limit";
import type { TeamEmail } from "@/lib/email/notify";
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
    <main className="mx-auto max-w-shell px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="font-display text-3xl text-chrome">EMAILS</h1>
      <p className="mt-2 text-sm text-light-grey">
        The latest 200 team emails. Failed and queued emails can be sent again.
      </p>

      {sentLastHour >= limit * 0.75 && (
        <p role="alert" className="mt-4 rounded-lg border border-orange/50 bg-orange/10 p-3 text-sm text-off-white">
          {sentLastHour} of {limit} emails allowed per hour were sent in the last hour.
          {sentLastHour >= limit ? " Sending is paused until the hour passes." : " This is unusually high."} If you did
          not expect this, open the Gmail Sent folder and check the account for unknown activity.
        </p>
      )}

      <nav aria-label="Filter by status" className="mt-6 flex flex-wrap gap-2">
        {[null, ...EMAIL_STATUSES].map((status) => (
          <Link
            key={status ?? "all"}
            href={status ? `/admin/emails?status=${status}` : "/admin/emails"}
            aria-current={selected === status ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm font-medium capitalize ${
              selected === status
                ? "border-orange bg-orange/20 text-off-white"
                : "border-white/15 bg-white/5 text-light-grey hover:text-off-white"
            }`}
          >
            {status ?? "All"}
          </Link>
        ))}
      </nav>

      {emails.length === 0 ? (
        <p className="card-bento mt-8 p-8 text-center text-light-grey">No emails to show.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {emails.map((email) => (
            <li key={email.id} className="card-bento flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <p className="font-semibold text-off-white [overflow-wrap:anywhere]">{email.team_name}</p>
                <p className="mt-0.5 text-sm text-light-grey">
                  {KINDS[email.kind]} ·{" "}
                  <span className={`font-semibold capitalize ${STATUS_STYLES[email.status]}`}>{email.status}</span> ·{" "}
                  {time.format(email.sent_at ?? email.created_at)}
                </p>
                {email.error && <p className="mt-1 text-sm text-orange [overflow-wrap:anywhere]">{email.error}</p>}
              </div>
              {email.status !== "sent" && <ResendButton emailId={email.id} teamName={email.team_name} />}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
