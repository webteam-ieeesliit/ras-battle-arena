import { ADMIN_SECTIONS } from "@/components/admin/sections";
import StarButton from "@/components/ui/StarButton";
import { hasRole, requireAdminPage } from "@/lib/auth/middleware";

export default async function AdminHome() {
  // Every role may open the panel; each sees only the sections it may use.
  const session = await requireAdminPage("finance");

  return (
    <main className="mx-auto max-w-shell px-6 py-12">
      <h1 className="font-display text-3xl text-chrome">ORGANIZER PANEL</h1>
      <p className="mt-3 text-light-grey">
        Signed in as {session.email} ({session.role}).
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ADMIN_SECTIONS.filter((s) => hasRole(session, s.role)).map((s) => (
          <StarButton key={s.href} href={s.href} className="w-full">
            {s.label}
          </StarButton>
        ))}
      </div>
    </main>
  );
}
