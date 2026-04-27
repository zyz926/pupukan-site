import { auth } from "@/auth";
import { ADMIN_LOGIN_PATH, ADMIN_PATH, isAdminPath } from "@/lib/admin-path";
import { NextResponse } from "next/server";

const SITE_LOGIN_PATH = "/login";
const SITE_PROTECTED_PREFIXES = ["/profile"];

export default auth((req) => {
  const path = req.nextUrl.pathname;
  const isCustomAdminPath = ADMIN_PATH !== "/admin";

  if (path.startsWith(ADMIN_LOGIN_PATH)) {
    if (isCustomAdminPath) {
      const internal = path.replace(ADMIN_PATH, "/admin");
      const url = req.nextUrl.clone();
      url.pathname = internal;
      return NextResponse.rewrite(url);
    }
    return NextResponse.next();
  }

  if (isAdminPath(path)) {
    const role = req.auth?.user?.role;
    if (role !== "ADMIN") {
      const url = new URL(ADMIN_LOGIN_PATH, req.nextUrl.origin);
      url.searchParams.set("callbackUrl", path);
      return NextResponse.redirect(url);
    }
    if (isCustomAdminPath) {
      const internal = path.replace(ADMIN_PATH, "/admin");
      const url = req.nextUrl.clone();
      url.pathname = internal;
      return NextResponse.rewrite(url);
    }
  }

  if (SITE_PROTECTED_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    if (!req.auth?.user?.id) {
      const url = new URL(SITE_LOGIN_PATH, req.nextUrl.origin);
      url.searchParams.set("callbackUrl", path);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
});

export const config = {
  // Skip NextAuth and static assets so /api/auth/* always returns JSON (avoids client JSON parse errors).
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
