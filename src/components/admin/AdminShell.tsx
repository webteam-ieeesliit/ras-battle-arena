"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import siteIcon from "@/app/icon.png";
import Icon, { type IconName } from "./icons";
import { THEME_COOKIE, NAV_COOKIE, type AdminTheme } from "./preferences";

export type NavItem = { href: string; label: string };

const ICONS: Record<string, IconName> = {
  "/admin": "dashboard",
  "/admin/teams": "teams",
  "/admin/payments": "payments",
  "/admin/export": "export",
  "/admin/emails": "emails",
  "/admin/draw": "draw",
  "/admin/results": "results",
  "/admin/competitions": "competitions",
  "/admin/schedule": "schedule",
  "/admin/sponsors": "sponsors",
  "/admin/committee": "committee",
  "/admin/settings": "settings",
};

const GROUPS: { label: string | null; hrefs: string[] }[] = [
  { label: null, hrefs: ["/admin"] },
  { label: "Registrations", hrefs: ["/admin/teams", "/admin/payments", "/admin/emails", "/admin/export"] },
  { label: "Competition", hrefs: ["/admin/draw", "/admin/results"] },
  {
    label: "Content",
    hrefs: ["/admin/competitions", "/admin/schedule", "/admin/sponsors", "/admin/committee", "/admin/settings"],
  },
];

function remember(name: string, value: string) {
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${name}=${value}; path=/admin; max-age=31536000; samesite=lax${secure}`;
}

export default function AdminShell({
  children,
  items,
  email,
  role,
  initialTheme,
  initialCollapsed,
  signOutAction,
}: {
  children: ReactNode;
  items: NavItem[];
  email: string;
  role: string;
  initialTheme: AdminTheme;
  initialCollapsed: boolean;
  signOutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [theme, setTheme] = useState<AdminTheme>(initialTheme);
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  // A page change closes the phone menu.
  useEffect(() => setMobileOpen(false), [pathname]);

  const allowed = new Map(items.map((item) => [item.href, item]));
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
  const current = items.find((item) => isActive(item.href));

  function toggleTheme() {
    const next: AdminTheme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    remember(THEME_COOKIE, next);
  }

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    remember(NAV_COOKIE, next ? "collapsed" : "open");
  }

  return (
    <div className="adm-root" data-theme={theme}>
      <div className="adm-shell" data-collapsed={collapsed} data-mobile-open={mobileOpen}>
        <aside className="adm-sidebar" aria-label="Admin navigation">
          <Link href="/admin" className="adm-brand" title="Battle Arena admin">
            <span className="adm-brand-mark" aria-hidden="true">
              <Image src={siteIcon} alt="" width={34} height={34} priority />
            </span>
            <span className="adm-brand-text">
              <span className="adm-brand-name">Battle Arena</span>
              <span className="adm-brand-sub">Organizer panel</span>
            </span>
          </Link>

          <nav className="adm-nav">
            {GROUPS.map((group) => {
              const links = group.hrefs.map((href) => allowed.get(href)).filter((i): i is NavItem => Boolean(i));
              if (links.length === 0) return null;
              return (
                <div key={group.label ?? "top"} className="adm-nav-group">
                  {group.label ? <div className="adm-nav-label">{group.label}</div> : null}
                  {links.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      className="adm-nav-link"
                    >
                      <Icon name={ICONS[item.href] ?? "dashboard"} />
                      <span className="adm-nav-text">{item.label}</span>
                    </Link>
                  ))}
                </div>
              );
            })}
          </nav>

          <div className="adm-sidebar-foot">
            <div className="adm-user-row" title={collapsed ? `${email} (${role})` : undefined}>
              <span className="adm-avatar" aria-hidden="true">
                {email.charAt(0)}
              </span>
              <span className="adm-user-text">
                <span className="adm-user-email">{email}</span>
                <span className="adm-user-role">{role}</span>
              </span>
            </div>
            <form action={signOutAction}>
              <button
                type="submit"
                className="adm-nav-link adm-signout"
                title={collapsed ? "Sign out" : undefined}
              >
                <Icon name="logout" />
                <span className="adm-nav-text">Sign out</span>
              </button>
            </form>
          </div>
        </aside>

        <button type="button" className="adm-backdrop" aria-label="Close menu" onClick={() => setMobileOpen(false)} />

        <div className="adm-main-col">
          <header className="adm-topbar">
            <button
              type="button"
              className="adm-icon-btn adm-nav-toggle-mobile"
              aria-label="Open menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((open) => !open)}
            >
              <Icon name="menu" />
            </button>
            <button
              type="button"
              className="adm-icon-btn adm-nav-toggle-desktop"
              aria-label={collapsed ? "Expand sidebar" : "Fold sidebar"}
              title={collapsed ? "Expand sidebar" : "Fold sidebar"}
              onClick={toggleCollapsed}
            >
              <Icon name={collapsed ? "chevronRight" : "chevronLeft"} />
            </button>
            <span className="adm-topbar-title">{current?.label ?? "Dashboard"}</span>
            <span className="adm-topbar-spacer" />
            <button
              type="button"
              className="adm-icon-btn"
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={theme === "dark" ? "Light theme" : "Dark theme"}
              onClick={toggleTheme}
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} />
            </button>
          </header>
          <main className="adm-content">{children}</main>
        </div>
      </div>
    </div>
  );
}
