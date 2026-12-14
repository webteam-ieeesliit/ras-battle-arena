import Link from "next/link";
import PageShell from "@/components/layout/PageShell";
import { getRegistrationWindow } from "@/lib/db/registration-school";
import UniversityRegistrationForm from "./UniversityRegistrationForm";

export const dynamic = "force-dynamic";

const eventDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Colombo",
});

export default async function UniversityRegistrationPage() {
  const window = await getRegistrationWindow("university").catch(() => null);
  const dateSummary = window
    ? `Registration dates: ${eventDate.format(window.opensAt)} – ${eventDate.format(window.closesAt)}`
    : undefined;

  return (
    <PageShell title="University team registration" intro={dateSummary}>
      {window?.status === "open" ? (
        <UniversityRegistrationForm />
      ) : (
        <div className="space-y-4">
          <p className="text-light-grey">Registration is currently closed.</p>
          <Link href="/register" className="text-light-grey underline hover:text-orange">View registration dates</Link>
        </div>
      )}
    </PageShell>
  );
}
