import Link from "next/link";
import { PAYMENT_ROLES, requireAdminPage } from "@/lib/auth/middleware";
import { UNIVERSITY_REGISTRATION_FEE } from "@/lib/content";
import { countPayments, listPayments } from "@/lib/db/payments";
import PaymentActions from "./PaymentActions";
import PaymentBadge from "./PaymentBadge";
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

  return (
    <main className="mx-auto max-w-shell px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="font-display text-3xl text-chrome">PAYMENTS</h1>
      <p className="mt-2 text-sm text-light-grey">
        University teams pay {UNIVERSITY_REGISTRATION_FEE}. Open each slip, check the amount, date and account, then verify
        or reject it. A team can be approved only after its payment is verified.
      </p>

      <nav aria-label="Filter by status" className="mt-6 flex flex-wrap gap-2">
        {[null, ...PAYMENT_STATUSES].map((status) => (
          <Link
            key={status ?? "all"}
            href={status ? `/admin/payments?status=${status}` : "/admin/payments"}
            aria-current={selected === status ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm font-medium capitalize ${
              selected === status
                ? "border-orange bg-orange/20 text-off-white"
                : "border-white/15 bg-white/5 text-light-grey hover:text-off-white"
            }`}
          >
            {status ? `${status} (${counts[status]})` : "All"}
          </Link>
        ))}
      </nav>

      {payments.length === 0 ? (
        <p className="card-bento mt-8 p-8 text-center text-light-grey">No payments to show.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {payments.map((payment) => (
            <li key={payment.slip_id} className="card-bento grid gap-5 p-5 md:grid-cols-[1fr_minmax(16rem,22rem)]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-lg font-semibold text-off-white [overflow-wrap:anywhere]">{payment.team_name}</p>
                  <PaymentBadge status={payment.status} />
                </div>
                <p className="mt-1 text-sm text-light-grey">
                  {payment.category_name}
                  {payment.university ? ` · ${payment.university}` : ""}
                </p>
                <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="inline text-light-grey">Expected: </dt>
                    <dd className="inline text-off-white">{UNIVERSITY_REGISTRATION_FEE}</dd>
                  </div>
                  <div>
                    <dt className="inline text-light-grey">Uploaded: </dt>
                    <dd className="inline text-off-white">{time.format(payment.created_at)}</dd>
                  </div>
                  <div>
                    <dt className="inline text-light-grey">Team status: </dt>
                    <dd className="inline capitalize text-off-white">{payment.team_status}</dd>
                  </div>
                  {payment.replacements > 0 && (
                    <div>
                      <dt className="inline text-light-grey">Replaced: </dt>
                      <dd className="inline text-off-white">once</dd>
                    </div>
                  )}
                  {payment.checked_at && (
                    <div className="sm:col-span-2">
                      <dt className="inline text-light-grey">Checked: </dt>
                      <dd className="inline text-off-white [overflow-wrap:anywhere]">
                        {payment.checked_by}, {time.format(payment.checked_at)}
                      </dd>
                    </div>
                  )}
                </dl>
                {payment.reused_by_others > 0 && (
                  <p role="alert" className="mt-3 rounded-lg border border-orange/50 bg-orange/10 p-2.5 text-sm text-off-white">
                    The same picture was uploaded by {payment.reused_by_others} other{" "}
                    {payment.reused_by_others === 1 ? "team" : "teams"}. Check this slip carefully.
                  </p>
                )}
                {/* Opens in a new tab through a route that checks the role on every request. */}
                <a
                  href={`/admin/payments/${payment.slip_id}/slip`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-block text-sm font-semibold text-orange hover:underline"
                >
                  Open the slip →
                </a>
              </div>
              <PaymentActions slipId={payment.slip_id} currentNote={payment.note} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
