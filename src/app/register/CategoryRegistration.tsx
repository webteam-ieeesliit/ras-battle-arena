import Link from "next/link";
import PageShell from "@/components/layout/PageShell";
import { getRegistrationWindow } from "@/lib/db/registration-school";
import RegistrationForm from "./RegistrationForm";
import type { RegistrationFormState } from "./submission";

const eventDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Colombo",
});

export default async function CategoryRegistration({
  category,
  action,
}: {
  category: "school" | "university";
  action: (state: RegistrationFormState, form: FormData) => Promise<RegistrationFormState>;
}) {
  const title = category === "school" ? "School team registration" : "University team registration";
  const window = await getRegistrationWindow(category).catch(() => null);
  const dateSummary = window
    ? "Registration dates: " + eventDate.format(window.opensAt) + " – " + eventDate.format(window.closesAt)
    : undefined;

  return (
    <PageShell title={title} intro={dateSummary}>
      {window?.status === "open" ? (
        <RegistrationForm category={category} action={action} />
      ) : (
        <div className="space-y-4">
          <p className="text-light-grey">Registration is currently closed.</p>
          <Link href="/register" className="text-light-grey underline hover:text-orange">View registration dates</Link>
        </div>
      )}
    </PageShell>
  );
}
