import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies"

const PROTECTED_ROUTES = [
  "/dashboard",
  "/projects",
  "/endpoints",
  "/events",
  "/api-keys",
  "/inbound",
];

const AUTH_ROUTES = ["/sign-in", "/sign-up"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = getSessionCookie(request);

  const isProtectedRoute = PROTECTED_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  const isAuthRoute = AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  if (!sessionCookie && isProtectedRoute) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signInUrl);
  }

  if (sessionCookie && isAuthRoute) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/projects/:path*",
    "/endpoints/:path*",
    "/events/:path*",
    "/api-keys/:path*",
    "/inbound/:path*",
    "/sign-in",
    "/sign-up",
  ],
};