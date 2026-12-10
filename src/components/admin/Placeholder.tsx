import { requireAdminPage, type AdminRole } from "@/lib/auth/middleware";

/** Stand-in for a screen not built yet. Replace the whole page in your task. */
export default async function Placeholder({
  title,
  task,
  role,
}: {
  title: string;
  task: string;
  role: AdminRole;
}) {
  await requireAdminPage(role);
  return (
    <main className="mx-auto max-w-shell px-6 py-12">
      <h1 className="font-display text-3xl text-chrome">{title}</h1>
      <p className="mt-4 text-light-grey">Not built yet. Task {task}.</p>
    </main>
  );
}
