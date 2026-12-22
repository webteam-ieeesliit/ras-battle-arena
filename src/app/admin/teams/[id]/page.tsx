import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/auth/middleware";
import { getTeamDetail } from "@/lib/db/admin-teams";
import Icon from "@/components/admin/icons";
import PageHeader from "@/components/admin/PageHeader";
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
    <div>
      <Link href="/admin/teams" className="adm-back">
        <Icon name="chevronLeft" size={16} />
        Back to teams
      </Link>

      <PageHeader
        eyebrow={team.category_name}
        title={team.team_name}
        description={`Registered ${formatDateTime(team.created_at)}`}
        actions={<StatusBadge status={team.status} />}
      />

      <div className="adm-split">
        <div className="adm-stack">
          <section className="adm-card adm-card-pad">
            <h2 className="adm-card-title">Registration details</h2>
            <dl className="adm-dl">
              <div>
                <dt>Contact email</dt>
                <dd>{team.contact_email}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{team.category_name}</dd>
              </div>
              {team.form_type === "school" ? (
                <>
                  <div>
                    <dt>School</dt>
                    <dd>{team.school_name ?? "—"}</dd>
                  </div>
                  <div>
                    <dt>Supervisor</dt>
                    <dd>{team.supervisor_name ?? "—"}</dd>
                  </div>
                  <div>
                    <dt>Supervisor phone</dt>
                    <dd>{team.supervisor_phone ?? "—"}</dd>
                  </div>
                  <div>
                    <dt>Supervisor email</dt>
                    <dd>{team.supervisor_email ?? "—"}</dd>
                  </div>
                  <div>
                    <dt>Under-18 consent</dt>
                    <dd>
                      {team.consent_confirmed ? "Confirmed" : "Not confirmed"}
                      {team.consent_confirmed_at ? ` (${formatDateTime(team.consent_confirmed_at)})` : ""}
                    </dd>
                  </div>
                </>
              ) : (
                <div>
                  <dt>University</dt>
                  <dd>{team.university ?? "—"}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className="adm-card">
            <div className="adm-card-pad">
              <h2 className="adm-card-title">Members ({team.members.length})</h2>
            </div>
            {team.members.length === 0 ? (
              <p className="adm-empty adm-muted">No members recorded for this team.</p>
            ) : (
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Full name</th>
                      {team.form_type === "school" ? (
                        <>
                          <th>Phone</th>
                          <th>Email</th>
                        </>
                      ) : null}
                      <th>Age</th>
                      {team.form_type === "university" ? <th>Student ID</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {team.members.map((member) => (
                      <tr key={member.id}>
                        <td className="adm-cell-strong">{member.full_name}</td>
                        {team.form_type === "school" ? (
                          <>
                            <td>{member.phone ?? "—"}</td>
                            <td>{member.email ?? "—"}</td>
                          </>
                        ) : null}
                        <td>{member.age ?? "—"}</td>
                        {team.form_type === "university" ? <td>{member.student_id ?? "—"}</td> : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="adm-stack">
          {team.reviewed_at ? (
            <section className="adm-card adm-card-pad">
              <h2 className="adm-card-title">Last review</h2>
              <dl className="adm-dl">
                <div>
                  <dt>Reviewed by</dt>
                  <dd>{team.reviewed_by ?? "—"}</dd>
                </div>
                <div>
                  <dt>Reviewed at</dt>
                  <dd>{formatDateTime(team.reviewed_at)}</dd>
                </div>
                {team.review_note ? (
                  <div>
                    <dt>Note</dt>
                    <dd>{team.review_note}</dd>
                  </div>
                ) : null}
              </dl>
            </section>
          ) : null}

          {team.form_type === "university" ? (
            <section className="adm-card adm-card-pad">
              <h2 className="adm-card-title">Payment</h2>
              <p>
                <PaymentBadge status={team.payment_status} />
              </p>
              <p className="adm-card-sub">
                {team.payment_status === "verified"
                  ? "Finance verified the payment. This team can be approved."
                  : "This team can be approved only after finance verifies its payment slip."}
              </p>
            </section>
          ) : null}

          <ReviewForm teamId={team.id} currentStatus={team.status} currentNote={team.review_note} />
        </div>
      </div>
    </div>
  );
}
