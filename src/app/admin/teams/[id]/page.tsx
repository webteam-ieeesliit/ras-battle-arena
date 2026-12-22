import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/auth/middleware";
import { getTeamDetail } from "@/lib/db/admin-teams";
import PaymentBadge from "../../payments/PaymentBadge";
import ReviewForm from "../ReviewForm";
import StatusBadge from "../StatusBadge";
import { teamIdSchema } from "../validation";

export const dynamic = "force-dynamic";

function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export default async function AdminTeamDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage("admin");

  const { id } = await params;
  if (!teamIdSchema.safeParse(id).success) {
    notFound();
  }

  const team = await getTeamDetail(id);
  if (!team) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-shell px-4 py-8 sm:px-6 sm:py-12">
      <Link
        href="/admin/teams"
        className="inline-flex items-center text-sm font-semibold text-light-grey hover:text-orange"
      >
        ← Back to team queue
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-chrome">{team.team_name}</h1>
          <p className="mt-1 text-sm text-light-grey">
            {team.category_name} · Registered {formatDateTime(team.created_at)}
          </p>
        </div>
        <StatusBadge status={team.status} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Left 2 columns: Team info + Members */}
        <div className="space-y-6 lg:col-span-2">
          <section className="card-bento p-6">
            <h2 className="font-display text-xl text-off-white">Registration details</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-light-grey">
                  Contact email
                </dt>
                <dd className="mt-1 break-all text-off-white">{team.contact_email}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-light-grey">
                  Category
                </dt>
                <dd className="mt-1 text-off-white">{team.category_name}</dd>
              </div>

              {team.form_type === "school" ? (
                <>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-light-grey">
                      School
                    </dt>
                    <dd className="mt-1 text-off-white">{team.school_name ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-light-grey">
                      Supervisor
                    </dt>
                    <dd className="mt-1 text-off-white">{team.supervisor_name ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-light-grey">
                      Supervisor phone
                    </dt>
                    <dd className="mt-1 text-off-white">{team.supervisor_phone ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-light-grey">
                      Supervisor email
                    </dt>
                    <dd className="mt-1 break-all text-off-white">{team.supervisor_email ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-light-grey">
                      Under-18 consent
                    </dt>
                    <dd className="mt-1 text-off-white">
                      {team.consent_confirmed ? "Confirmed" : "Not confirmed"}
                      {team.consent_confirmed_at
                        ? ` (${formatDateTime(team.consent_confirmed_at)})`
                        : ""}
                    </dd>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-light-grey">
                      University
                    </dt>
                    <dd className="mt-1 text-off-white">{team.university ?? "—"}</dd>
                  </div>
                </>
              )}
            </dl>
          </section>

          <section className="card-bento p-6">
            <h2 className="font-display text-xl text-off-white">
              Members ({team.members.length})
            </h2>
            {team.members.length === 0 ? (
              <p className="mt-3 text-sm text-light-grey">No members recorded for this team.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-light-grey">
                    <tr>
                      <th className="py-2.5 pr-4">Full name</th>
                      {team.form_type === "school" ? (
                        <>
                          <th className="py-2.5 pr-4">Phone</th>
                          <th className="py-2.5 pr-4">Email</th>
                        </>
                      ) : null}
                      <th className="py-2.5 pr-4">Age</th>
                      {team.form_type === "university" ? (
                        <th className="py-2.5">Student ID</th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {team.members.map((member) => (
                      <tr key={member.id}>
                        <td className="py-3 pr-4 font-medium text-off-white">{member.full_name}</td>
                        {team.form_type === "school" ? (
                          <>
                            <td className="py-3 pr-4 text-light-grey">{member.phone ?? "—"}</td>
                            <td className="py-3 pr-4 break-all text-light-grey">{member.email ?? "—"}</td>
                          </>
                        ) : null}
                        <td className="py-3 pr-4 text-light-grey">{member.age ?? "—"}</td>
                        {team.form_type === "university" ? (
                          <td className="py-3 font-mono text-light-grey">
                            {member.student_id ?? "—"}
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Right column: Review history + Decision form */}
        <div className="space-y-6">
          {team.reviewed_at ? (
            <section className="card-bento p-6">
              <h2 className="font-display text-lg text-off-white">Last review</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-light-grey">
                    Reviewed by
                  </dt>
                  <dd className="mt-0.5 text-off-white">{team.reviewed_by ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-light-grey">
                    Reviewed at
                  </dt>
                  <dd className="mt-0.5 text-off-white">{formatDateTime(team.reviewed_at)}</dd>
                </div>
                {team.review_note ? (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-light-grey">
                      Note
                    </dt>
                    <dd className="mt-0.5 whitespace-pre-wrap text-off-white">
                      {team.review_note}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </section>
          ) : null}

          {team.form_type === "university" ? (
            <section className="card-bento p-6">
              <h2 className="font-display text-lg text-off-white">Payment</h2>
              <div className="mt-3">
                <PaymentBadge status={team.payment_status} />
              </div>
              <p className="mt-3 text-sm text-light-grey">
                {team.payment_status === "verified"
                  ? "Finance verified the payment. This team can be approved."
                  : "This team can be approved only after finance verifies its payment slip."}
              </p>
            </section>
          ) : null}

          <ReviewForm
            teamId={team.id}
            currentStatus={team.status}
            currentNote={team.review_note}
          />
        </div>
      </div>
    </main>
  );
}
