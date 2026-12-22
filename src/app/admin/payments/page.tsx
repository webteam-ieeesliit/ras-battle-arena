import Link from "next/link";
import PageHeader from "@/components/admin/PageHeader";
import { PAYMENT_ROLES, requireAdminPage } from "@/lib/auth/middleware";
import { UNIVERSITY_REGISTRATION_FEE } from "@/lib/content";
import { countPayments, listPayments } from "@/lib/db/payments";
import PaymentBadge from "./PaymentBadge";
import SlipReview, { type SlipSummary } from "./SlipReview";
import { PAYMENT_STATUSES, parsePaymentFilter } from "./validation";

export const dynamic = "force-dynamic";

const time = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdminPage(PAYMENT_ROLES);

  const selected = parsePaymentFilter((await searchParams).status);
  const [counts, payments] = await Promise.all([countPayments(), listPayments(selected)]);
  const total = counts.pending + counts.verified + counts.rejected;

  const rows = payments.map((payment) => ({
    payment,
    slip: {
      slipId: payment.slip_id,
      teamName: payment.team_name,
      category: payment.category_name,
      university: payment.university,
      expected: UNIVERSITY_REGISTRATION_FEE,
      uploaded: time.format(payment.created_at),
      teamStatus: payment.team_status,
      status: payment.status,
      note: payment.note,
      reusedByOthers: payment.reused_by_others,
      replaced: payment.replacements > 0,
      checked: payment.checked_at ? `${payment.checked_by}, ${time.format(payment.checked_at)}` : null,
    } satisfies SlipSummary,
  }));

  return (
    <div>
      <PageHeader
        eyebrow="Registrations"
        title="Payments"
        description={`University teams pay ${UNIVERSITY_REGISTRATION_FEE}. Open each slip, check the amount, date and account, then verify or reject it. A team can be approved only after its payment is verified.`}
      />

      <nav aria-label="Filter by status" className="adm-toolbar">
        <div className="adm-seg">
          {[null, ...PAYMENT_STATUSES].map((status) => (
            <Link
              key={status ?? "all"}
              href={status ? `/admin/payments?status=${status}` : "/admin/payments"}
              aria-current={selected === status ? "page" : undefined}
            >
              {status ?? "All"}
              <span className="adm-count">{status ? counts[status] : total}</span>
            </Link>
          ))}
        </div>
      </nav>

      {rows.length === 0 ? (
        <div className="adm-card adm-empty">
          <strong>No payments to show.</strong>
          <span>Slips appear here when University teams register.</span>
        </div>
      ) : (
        <>
          <ul className="adm-cards adm-only-mobile">
            {rows.map(({ payment, slip }) => (
              <li key={payment.slip_id} className="adm-card adm-row-card">
                <div className="adm-row-card-top">
                  <div>
                    <span className="adm-cell-strong">{payment.team_name}</span>
                    <span className="adm-cell-sub">
                      {payment.category_name}
                      {payment.university ? ` · ${payment.university}` : ""}
                    </span>
                  </div>
                  <PaymentBadge status={payment.status} />
                </div>
                <div className="adm-row-card-meta">
                  <span>
                    {time.format(payment.created_at)}
                    {payment.reused_by_others > 0 ? " · picture reused" : ""}
                  </span>
                  <SlipReview slip={slip} small />
                </div>
              </li>
            ))}
          </ul>

          <div className="adm-table-wrap adm-hide-mobile">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Team</th>
                  <th>Category</th>
                  <th>Expected</th>
                  <th>Uploaded</th>
                  <th>Payment</th>
                  <th>Flags</th>
                  <th className="adm-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ payment, slip }) => (
                  <tr key={payment.slip_id}>
                    <td className="adm-cell-strong">
                      {payment.team_name}
                      {payment.university ? <span className="adm-cell-sub">{payment.university}</span> : null}
                    </td>
                    <td>{payment.category_name}</td>
                    <td>{UNIVERSITY_REGISTRATION_FEE}</td>
                    <td>{time.format(payment.created_at)}</td>
                    <td>
                      <PaymentBadge status={payment.status} />
                    </td>
                    <td>
                      {payment.reused_by_others > 0 ? (
                        <span className="adm-badge adm-badge--pending">Picture reused</span>
                      ) : payment.replacements > 0 ? (
                        <span className="adm-muted">Replaced once</span>
                      ) : (
                        <span className="adm-muted">—</span>
                      )}
                    </td>
                    <td className="adm-right">
                      <SlipReview slip={slip} small />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="adm-table-foot">
              Showing {rows.length} of {total} slips
            </div>
          </div>
        </>
      )}
    </div>
  );
}
