import { getAdminSession } from "@/lib/auth/middleware";

/** Match results entry and publishing (SRS FR-9). */
export default async function AdminResultsPage() {
  const session = await getAdminSession();
  if (!session) {
    return (
      <main className="grid min-h-screen place-items-center px-6">
        <p className="text-sm text-muted-grey">Admin sign-in required.</p>
      </main>
    );
  }

  // TODO: per-category result entry, then a publish step that reveals them.
  return (
    <main className="mx-auto max-w-shell px-6 py-28">
      <h1 className="font-display text-3xl text-chrome">RESULTS</h1>
    </main>
  );
}
