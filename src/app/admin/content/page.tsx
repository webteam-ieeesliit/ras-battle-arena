import { notFound } from "next/navigation";
import { getAdminSession } from "@/lib/auth/middleware";

/** Page, schedule, sponsor and committee editing (SRS FR-10, FR-16). 404 without a session. */
export default async function AdminContentPage() {
  const session = await getAdminSession();
  if (!session) notFound();

  // TODO: edit the records that src/lib/content.ts currently hard-codes.
  return (
    <main className="mx-auto max-w-shell px-6 py-28">
      <h1 className="font-display text-3xl text-chrome">CONTENT</h1>
    </main>
  );
}
