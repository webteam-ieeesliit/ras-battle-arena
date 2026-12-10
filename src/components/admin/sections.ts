/**
 * Every admin screen, listed once. All of them already exist as placeholders, so
 * a task fills in its own folder and never has to edit this file or the layout.
 */
import type { AdminRole } from "@/lib/auth/middleware";

export const ADMIN_SECTIONS: { href: string; label: string; role: AdminRole; task: string }[] = [
  { href: "/admin/teams", label: "Teams", role: "admin", task: "BA-04" },
  { href: "/admin/export", label: "Export", role: "admin", task: "BA-05" },
  { href: "/admin/emails", label: "Emails", role: "admin", task: "BA-03" },
  { href: "/admin/draw", label: "Draw", role: "admin", task: "BA-06" },
  { href: "/admin/results", label: "Results", role: "admin", task: "BA-07" },
  { href: "/admin/competitions", label: "Competitions", role: "editor", task: "BA-09" },
  { href: "/admin/schedule", label: "Schedule", role: "editor", task: "BA-10" },
  { href: "/admin/sponsors", label: "Sponsors", role: "editor", task: "BA-11" },
  { href: "/admin/committee", label: "Committee", role: "editor", task: "BA-12" },
  { href: "/admin/settings", label: "Settings", role: "editor", task: "BA-13" },
];
