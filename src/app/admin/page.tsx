import { notFound } from "next/navigation";
import { getAdminSession } from "@/lib/auth/middleware";

/**
 * Team approval queue (SRS FR-7). Auth is not wired up yet and the guard fails
 * closed. Without a session the route answers 404, so the public cannot tell
 * an admin area exists or how it is set up.
 */
export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) notFound();

  // TODO: list pending teams with approve / reject actions and a CSV export.
  return (
    <main className="mx-auto max-w-shell px-6 py-28">
      <h1 className="font-display text-3xl text-chrome">APPROVAL QUEUE</h1>
    </main>
  );
}
