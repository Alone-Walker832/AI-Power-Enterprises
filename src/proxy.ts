/**
 * Runs before matching requests. It hides the admin area behind ADMIN_PATH and keeps the session
 * cookie fresh. It is a convenience layer only: pages, actions and the database each check access
 * again for themselves.
 */
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_GATE_HEADER,
  SESSION_COOKIE_OPTIONS,
  adminPath,
  supabaseConfig,
} from "@/lib/auth/config";

const ACCOUNT_PATHS = /^\/(dashboard|login|signup|forgot-password|reset-password|auth)(\/|$)/;

const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

interface Plan {
  /** Internal destination when the URL shown is not the route that renders. */
  rewrite?: string;
  gate?: string;
}

/** Refreshes an expiring session and returns the response with any new cookies on it. */
async function respond(request: NextRequest, { rewrite, gate }: Plan) {
  const build = () => {
    const headers = new Headers(request.headers);
    headers.delete(ADMIN_GATE_HEADER);
    if (gate) headers.set(ADMIN_GATE_HEADER, gate);
    const init = { request: { headers } };
    if (!rewrite) return NextResponse.next(init);
    const url = request.nextUrl.clone();
    url.pathname = rewrite;
    return NextResponse.rewrite(url, init);
  };

  let response = build();
  let signedIn = false;
  const config = supabaseConfig();
  if (config && request.cookies.getAll().some((cookie) => cookie.name.startsWith("sb-"))) {
    const supabase = createServerClient(config.url, config.anonKey, {
      cookieOptions: SESSION_COOKIE_OPTIONS,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list, cacheHeaders) => {
          for (const { name, value } of list) request.cookies.set(name, value);
          response = build();
          for (const { name, value, options } of list) response.cookies.set(name, value, options);
          for (const [key, value] of Object.entries(cacheHeaders ?? {})) {
            response.headers.set(key, value);
          }
        },
      },
    });
    // Validates the token and refreshes it when it has expired.
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims);
  }
  return { response, signedIn };
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const secret = adminPath();

  // The internal admin folder does not exist as far as visitors are concerned.
  if (/^\/admin(\/|$)/i.test(pathname)) {
    return (await respond(request, { rewrite: "/_not-found-admin" })).response;
  }

  if (secret && (pathname === `/${secret}` || pathname.startsWith(`/${secret}/`))) {
    const { response } = await respond(request, {
      rewrite: `/admin${pathname.slice(secret.length + 1)}`,
      gate: secret,
    });
    for (const [key, value] of Object.entries(PRIVATE_HEADERS)) response.headers.set(key, value);
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  }

  if (ACCOUNT_PATHS.test(pathname)) {
    const { response, signedIn } = await respond(request, {});
    if (!signedIn && /^\/dashboard(\/|$)/.test(pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.search = `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
    for (const [key, value] of Object.entries(PRIVATE_HEADERS)) response.headers.set(key, value);
    return response;
  }

  // Public pages: only make sure nobody can forge the gate header.
  if (!request.headers.has(ADMIN_GATE_HEADER)) return NextResponse.next();
  return (await respond(request, {})).response;
}

export const config = {
  // Everything except build assets and files with a static extension.
  matcher: [
    "/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|css|js|map|txt|xml|webmanifest|woff2?)$).*)",
  ],
};
