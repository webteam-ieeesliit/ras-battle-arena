import Link from "next/link";
import PageShell from "@/components/layout/PageShell";
import type { FormState } from "@/components/ui/form";
import { registrationIsOpen } from "@/lib/validation/registration";
import RegistrationForm from "./RegistrationForm";

export default function CategoryRegistration({
  category,
  action,
}: {
  category: "school" | "university";
  action: (state: FormState, form: FormData) => Promise<FormState>;
}) {
  const title = category === "school" ? "School team registration" : "University team registration";

  return (
    <PageShell title={title}>
      {registrationIsOpen() ? (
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
