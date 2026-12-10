import type { Metadata } from "next";
import Link from "next/link";
import { ADMIN_SECTIONS } from "@/components/admin/sections";
import { getAdminSession, hasRole } from "@/lib/auth/middleware";
import { signOut } from "./login/actions";

/** The admin area is never indexed, whatever a page inside it returns. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();

  return (
    <>
      {session ? (
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-white/10 px-6 py-4 text-sm font-semibold text-light-grey">
          <Link href="/admin" className="text-off-white">
            Admin
          </Link>
          {ADMIN_SECTIONS.filter((s) => hasRole(session, s.role)).map((s) => (
            <Link key={s.href} href={s.href} className="hover:text-orange">
              {s.label}
            </Link>
          ))}
          <form action={signOut} className="ml-auto">
            <button type="submit" className="btn-blade btn-blade--ember">
              Sign out
            </button>
          </form>
        </nav>
      ) : null}
      {children}
    </>
  );
}
