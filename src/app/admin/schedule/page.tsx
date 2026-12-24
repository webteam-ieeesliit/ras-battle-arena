import PageHeader from "@/components/admin/PageHeader";
import { requireAdminPage } from "@/lib/auth/middleware";
import { query } from "@/lib/db/client";
import { listCompetitionOptions, listScheduleItems } from "@/lib/db/schedule-admin";
import { ItemControls, ItemForm } from "./ScheduleForms";

export const dynamic = "force-dynamic";

const formatDate = (day: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }).format(
    new Date(day)
  );

export default async function AdminSchedulePage() {
  await requireAdminPage("editor");
  const [items, competitions] = await Promise.all([listScheduleItems(query), listCompetitionOptions(query)]);
  const names = new Map(competitions.map((c) => [c.id, c.name]));

  return (
    <div className="adm-stack">
      <PageHeader title="Schedule" description="Manage the key dates. Items appear in the order shown here." />

      <section className="adm-card adm-card-pad adm-stack">
        <h2 className="adm-card-title">Add a key date</h2>
        <ItemForm competitions={competitions} />
      </section>

      {items.length === 0 ? (
        <div className="adm-card adm-empty">
          <strong>No key dates yet.</strong>
          <span>Add the first one above.</span>
        </div>
      ) : (
        items.map((item, index) => (
          <article key={item.id} className="adm-card adm-card-pad adm-stack">
            <div>
              <h2 className="adm-card-title">{item.title}</h2>
              <p className="adm-card-sub">
                {formatDate(item.occurs_on)}, {names.get(item.competition_id ?? "") ?? "General"}{" "}
                <span className={`adm-badge ${item.active ? "adm-badge--good" : "adm-badge--neutral"}`}>
                  {item.active ? "Visible" : "Hidden"}
                </span>
              </p>
              {item.description && <p>{item.description}</p>}
            </div>
            <ItemControls item={item} first={index === 0} last={index === items.length - 1} />
            <details>
              <summary className="adm-muted">Edit</summary>
              <ItemForm item={item} competitions={competitions} />
            </details>
          </article>
        ))
      )}
    </div>
  );
}
