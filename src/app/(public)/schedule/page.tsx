import type { Metadata } from "next";
import StarButton from "@/components/ui/StarButton";
import { listPublicSchedule, type PublicScheduleItem } from "@/lib/db/schedule";
import { todayInSriLanka } from "@/lib/db/schedule-admin";

export const metadata: Metadata = {
  title: "Schedule | Battle Arena",
  description: "Key dates for Battle Arena: what is coming up and what has already happened.",
};

// Read the database on every visit, so a changed date shows at once.
export const dynamic = "force-dynamic";

const formatDate = (day: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(
    new Date(day)
  );

export default async function SchedulePage() {
  let items: PublicScheduleItem[] | null = null;
  try {
    items = await listPublicSchedule();
  } catch (error) {
    console.error("Could not load the schedule", error);
  }
  const today = todayInSriLanka();

  return (
    <main className="mx-auto max-w-3xl px-6 py-28">
      <p className="eyebrow">Battle Arena</p>
      <h1 className="mt-4 font-display text-4xl text-chrome sm:text-5xl">SCHEDULE</h1>

      {!items ? (
        <p className="mt-10 text-light-grey">We could not load the schedule just now. Please try again shortly.</p>
      ) : items.length === 0 ? (
        <p className="mt-10 text-light-grey">The key dates will be announced soon. Please check back.</p>
      ) : (
        <ol className="mt-10 space-y-4">
          {items.map((item) => {
            const past = item.occurs_on < today;
            return (
              <li key={item.id} className="rounded-xl border border-light-grey/20 p-5">
                <p className="text-sm text-muted-grey">
                  <time dateTime={item.occurs_on}>{formatDate(item.occurs_on)}</time>
                  {" · "}
                  <span className={past ? "" : "text-amber"}>
                    {past ? "Past" : item.occurs_on === today ? "Today" : "Upcoming"}
                  </span>
                </p>
                <h2 className={`mt-2 break-words font-display text-xl ${past ? "text-muted-grey" : "text-off-white"}`}>
                  {item.title}
                </h2>
                {item.description && (
                  <p className="mt-2 break-words leading-relaxed text-light-grey">{item.description}</p>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <StarButton href="/" className="mt-12">
        Back to Battle Arena
      </StarButton>
    </main>
  );
}
