/** Look-and-feel choices the organizer makes in the admin portal, kept in plain cookies. */
export const THEME_COOKIE = "ba_admin_theme";
export const NAV_COOKIE = "ba_admin_nav";

export type AdminTheme = "dark" | "light";

export function parseTheme(value: string | undefined): AdminTheme {
  return value === "light" ? "light" : "dark";
}

export function parseCollapsed(value: string | undefined): boolean {
  return value === "collapsed";
}
