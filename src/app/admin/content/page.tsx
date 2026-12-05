import { getAdminSession } from "@/lib/auth/middleware";

/** Page, schedule, sponsor and committee editing (SRS FR-10, FR-16). */
export default async function AdminContentPage() {
  const session = await getAdminSession();
  if (!session) {
    return (
      <main className="grid min-h-screen place-items-center px-6">
        <p className="text-sm text-muted-grey">Admin sign-in required.</p>
      </main>
    );
  }

  // TODO: edit the records that src/lib/content.ts currently hard-codes.
  return (
    <main className="mx-auto max-w-shell px-6 py-28">
      <h1 className="font-display text-3xl text-chrome">CONTENT</h1>
    </main>
  );
}
