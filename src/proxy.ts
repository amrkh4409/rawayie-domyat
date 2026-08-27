import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";

import { routing } from "@/i18n/routing";

const handleI18nRouting = createMiddleware(routing);

const AUTH_COOKIES = ["access_token", "refresh_token"] as const;

const PROTECTED_PREFIXES = [
  "/profile",
  "/bookmarks",
  "/notifications",
  "/studio",
  "/admin",
];

const PUBLIC_ADMIN_PREFIXES = ["/admin/media"];

function stripLocalePrefix(pathname: string): string {
  if (pathname === "/en") return "/";
  if (pathname.startsWith("/en/")) return pathname.slice(3);
  return pathname;
}

function localeFromPathname(pathname: string): string {
  return pathname === "/en" || pathname.startsWith("/en/")
    ? "en"
    : routing.defaultLocale;
}

function isProtectedPath(innerPath: string): boolean {
  if (PUBLIC_ADMIN_PREFIXES.some((prefix) => innerPath.startsWith(prefix)))
    return false;

  return PROTECTED_PREFIXES.some(
    (prefix) => innerPath === prefix || innerPath.startsWith(`${prefix}/`),
  );
}

function hasAuthCookie(request: NextRequest): boolean {
  return AUTH_COOKIES.some((name) => Boolean(request.cookies.get(name)?.value));
}

function redirectToLogin(
  request: NextRequest,
  locale: string,
  nextPath: string,
): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = `${locale === "en" ? "/en" : ""}/login`;
  url.search = `?next=${encodeURIComponent(nextPath + request.nextUrl.search)}`;
  return NextResponse.redirect(url);
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!hasAuthCookie(request) && isProtectedPath(stripLocalePrefix(pathname))) {
    return redirectToLogin(request, localeFromPathname(pathname), pathname);
  }

  const response = handleI18nRouting(request);
  response.headers.set("x-pathname", pathname);
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
