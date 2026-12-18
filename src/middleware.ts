/**
 * Keeps the two portals apart (ADMIN_PORTAL.md). This is the first lock only:
 * the admin pages and actions check the same things again on the server.
 */
import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_HEADER, checkAccess, portal } from "@/lib/auth/portal";

const notFound = (request: NextRequest) =>
  NextResponse.rewrite(new URL("/404-not-published", request.url), { status: 404 });

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");
  const mode = portal();

  if (mode === "public") return isAdminPath ? notFound(request) : NextResponse.next();
  if (mode === "both" && !isAdminPath) return NextResponse.next();

  const access = await checkAccess(request.headers.get(ACCESS_HEADER));
  if (!access.allowed) return notFound(request);

  if (pathname === "/") return NextResponse.redirect(new URL("/admin", request.url));
  if (!isAdminPath) return notFound(request);

  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  // Static files and artwork carry no data and are skipped. That includes the
  // site icons, so the admin portal shows the same favicon as the website.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|assets/|hero-frames/).*)"],
};
