import { getAdminSession } from "@/lib/auth/middleware";

/**
 * Team approval queue (SRS FR-7). Auth is not wired up yet and the guard fails
 * closed, so the panel shows a locked state instead of any registration data.
 */
export default async function AdminPage() {
  const session = await getAdminSession();

  if (!session) {
    return (
      <main className="grid min-h-screen place-items-center px-6 text-center">
        <div className="card-bento max-w-md p-10">
          <h1 className="font-display text-2xl text-off-white">ADMIN AREA</h1>
          <p className="mt-4 text-sm text-light-grey">
            Sign-in is not configured yet. Pick an auth provider and implement
            <code className="mx-1 text-amber">getAdminSession()</code>
            before this panel goes live.
          </p>
        </div>
      </main>
    );
  }

  // TODO: list pending teams with approve / reject actions and a CSV export.
  return (
    <main className="mx-auto max-w-shell px-6 py-28">
      <h1 className="font-display text-3xl text-chrome">APPROVAL QUEUE</h1>
    </main>
  );
}
