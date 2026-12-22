import type { Metadata } from "next";
import { cookies } from "next/headers";
import "@/styles/admin.css";
import AdminShell from "@/components/admin/AdminShell";
import { NAV_COOKIE, THEME_COOKIE, parseCollapsed, parseTheme } from "@/components/admin/preferences";
import { ADMIN_SECTIONS } from "@/components/admin/sections";
import { getAdminSession, hasRole } from "@/lib/auth/middleware";
import { signOut } from "./login/actions";

/** The admin area is never indexed, whatever a page inside it returns. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [session, jar] = await Promise.all([getAdminSession(), cookies()]);
  const theme = parseTheme(jar.get(THEME_COOKIE)?.value);

  // Signed out: only the themed page (the sign-in form), without the menu.
  if (!session) {
    return (
      <div className="adm-root" data-theme={theme}>
        {children}
      </div>
    );
  }

  const items = [
    { href: "/admin", label: "Dashboard" },
    ...ADMIN_SECTIONS.filter((s) => hasRole(session, s.role)).map((s) => ({ href: s.href, label: s.label })),
  ];

  return (
    <AdminShell
      items={items}
      email={session.email}
      role={session.role}
      initialTheme={theme}
      initialCollapsed={parseCollapsed(jar.get(NAV_COOKIE)?.value)}
      signOutAction={signOut}
    >
      {children}
    </AdminShell>
  );
}
