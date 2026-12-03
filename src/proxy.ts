import { type NextRequest, NextResponse } from "next/server";

import { IGRP_LOCALES, igrpSyncLocaleCookie } from "@igrp/framework-next/i18n";
import { staleAuthCookies } from "@igrp/framework-next-auth/cookies";
import { igrpMiddlewareDecision } from "@igrp/framework-next-auth/middleware";

// Import the instance from its own module, not "@/lib/auth", which also carries
// the session helpers for server components (see lib/auth-instance.ts).
import { auth, PREVIEW_SESSION_STUB } from "@/lib/auth-instance";
import { LOGOUT_PENDING_COOKIE } from "@/lib/logout-pending";

/**
 * Content-Security-Policy, enforced in production (see `cspHeaderName`).
 * Violations are POSTed to `/api/csp-report`, which logs them on the server.
 *
 * style-src allows 'unsafe-inline' deliberately and permanently: Radix (used
 * throughout the design system for Popover/DropdownMenu/Tooltip/Select/
 * HoverCard/ContextMenu) sets inline `style` attributes at runtime for
 * floating-UI positioning, with no CSP nonce escape hatch — this is not
 * fixable from application code.
 *
 * script-src does NOT allow 'unsafe-inline'. Inline scripts carry the
 * per-request nonce instead: Next.js reads it from this policy on the request
 * headers for its own scripts, and the root layout passes `x-nonce` to
 * IGRPRootLayout for next-themes' theme boot script.
 */
function buildCsp(nonce?: string): string {
  // A bare domain allows both schemes; an entry with a scheme (the MinIO
  // URL, or an ALLOWED_DOMAINS entry written as a URL) is used as given.
  const imageDomains = [
    process.env.NEXT_PUBLIC_IGRP_MINIO_URL ?? "",
    ...(process.env.NEXT_PUBLIC_ALLOWED_DOMAINS ?? "").split(","),
  ]
    .map((domain) => domain.trim().replace(/\/+$/, ""))
    .filter(Boolean)
    .flatMap((domain) =>
      /^https?:\/\//i.test(domain)
        ? [domain]
        : [`https://${domain}`, `http://${domain}`],
    );

  // form-action defaults to 'self' and would otherwise silently block the
  // logout page's cross-origin POST to the IdP's end_session_endpoint.
  let authIssuerOrigin = "";
  try {
    authIssuerOrigin = process.env.IGRP_AUTH_ISSUER
      ? new URL(process.env.IGRP_AUTH_ISSUER).origin
      : "";
  } catch {
    // Malformed IGRP_AUTH_ISSUER — omit rather than break header construction.
  }

  return [
    "default-src 'self'",
    `script-src 'self'${nonce ? ` 'nonce-${nonce}'` : ""}`,
    "style-src 'self' 'unsafe-inline'",
    // blob: is the local preview of a file picked for upload.
    `img-src 'self' data: blob:${imageDomains.length ? ` ${imageDomains.join(" ")}` : ""}`,
    "font-src 'self'",
    "connect-src 'self'",
    `form-action 'self'${authIssuerOrigin ? ` ${authIssuerOrigin}` : ""}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    `report-uri ${BASE_PATH}${CSP_REPORT_PATH}`,
  ].join("; ");
}

// Edge-safe subset of the i18n config (never import "@/i18n" here).
const LOCALE_SYNC = {
  locales: IGRP_LOCALES,
  resolution: "session-first" as const,
};

const IS_PRODUCTION = process.env.NODE_ENV === "production";

/**
 * Enforced unless IGRP_CSP_ENFORCE=false — the per-environment escape hatch
 * back to report-only if a deploy hits a violation the policy does not list.
 */
const cspHeaderName = () =>
  process.env.IGRP_CSP_ENFORCE === "false"
    ? "Content-Security-Policy-Report-Only"
    : "Content-Security-Policy";

/**
 * Adds the CSP in production. Only the CSP lives here because it carries a
 * per-request nonce; the fixed security headers (X-Frame-Options, HSTS, …)
 * are set by `next.config.ts` `headers()`, which also covers the paths this
 * proxy's matcher skips.
 */
function withSecurityHeaders(
  response: NextResponse,
  csp = buildCsp(),
): NextResponse {
  if (IS_PRODUCTION) {
    response.headers.set(cspHeaderName(), csp);
  }
  return response;
}

// `/api/health` is the container HEALTHCHECK target (docker/*/Dockerfile). Behind
// auth it answered 307 → /login, and `wget` followed the redirect — so the probe
// tested the login page at the public origin (or failed outright when the
// container cannot reach that origin) and never reached the health route.
// `/api/csp-report` receives browser CSP reports, which are sent without cookies.
// /login, /logout, /api/auth and static assets are public in the framework.
const CSP_REPORT_PATH = "/api/csp-report";
const PUBLIC_PATHS = ["/api/health", CSP_REPORT_PATH];

// Build-time constant — baked in by Next.js for NEXT_PUBLIC_* vars.
// Needed for raw URL construction in the proxy, where next/navigation isn't available.
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * Next.js proxy (the `middleware` file before Next.js 16): auth check + CSP.
 *
 * Proxy runs on the Node.js runtime only; Next.js 16 rejects a `runtime` export here.
 *
 * The auth decision (bypass, public paths, logout-pending backstop, token,
 * host logout, callbackUrl) is the framework's `igrpMiddlewareDecision`; this
 * file turns it into a response and applies the CSP.
 *
 * x-current-path is injected as a request header on every passing response so
 * server components can build a callbackUrl when they need to redirect to login.
 */
export async function proxy(request: NextRequest) {
  return expireStaleAuthCookies(request, await handleRequest(request));
}

/**
 * Expires this app's previous-generation auth cookies on whatever response the
 * proxy produced (pass-through or redirect alike).
 *
 * Auth cookies are now confined to the app's basePath, under a new name. The
 * names this app used to write at `Path=/` are no longer read, but the browser
 * keeps sending them to every path on the host — including the IdP — until
 * they expire. `staleAuthCookies` derives those names from this app's basePath
 * only, so another co-hosted app's cookies are never touched. A no-op once the
 * old cookies are gone, and always for a root-path app.
 */
function expireStaleAuthCookies(
  request: NextRequest,
  response: NextResponse,
): NextResponse {
  const names = request.cookies.getAll().map((cookie) => cookie.name);
  for (const { name, options } of staleAuthCookies(BASE_PATH, names)) {
    response.cookies.set(name, "", options);
  }
  return response;
}

async function handleRequest(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  const currentPath = pathname + search;

  // Passes the request through, forwarding the current path and a fresh CSP
  // nonce (`x-nonce`, read by the root layout) to server components.
  const nextWithPath = (): NextResponse => {
    const nonce = btoa(crypto.randomUUID());
    const csp = buildCsp(nonce);
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-current-path", currentPath);
    requestHeaders.set("x-nonce", nonce);
    // Next.js takes the nonce for its own inline scripts from the request's policy.
    if (IS_PRODUCTION) {
      requestHeaders.set(cspHeaderName(), csp);
    }
    return withSecurityHeaders(
      NextResponse.next({ request: { headers: requestHeaders } }),
      csp,
    );
  };

  // Auth bypass: next-auth's SessionProvider fetches /api/auth/session again
  // whenever it remounts (React's dev double effects; seen on Next 16). The
  // bypass redirect below would answer with the home page's HTML, the client
  // would read "no session", and the session watcher would bounce to /login and
  // from there to /. Answer with the same stub the layouts pass instead.
  if (
    pathname === "/api/auth/session" &&
    (auth.isPreviewMode() || auth.isAuthDisabled())
  ) {
    return withSecurityHeaders(NextResponse.json(PREVIEW_SESSION_STUB));
  }

  // Redirect URLs come from the framework (`auth.resolveAppUrl`), not
  // `new URL(path, request.url)`: behind a TLS-terminating proxy `request.url`
  // carries the INTERNAL origin, so a Location built from it points the browser
  // somewhere it cannot reach.
  const decision = await igrpMiddlewareDecision(request, auth, {
    publicPaths: PUBLIC_PATHS,
    logoutPendingCookie: LOGOUT_PENDING_COOKIE,
    basePath: BASE_PATH,
  });
  if (decision.type === "redirect") {
    return withSecurityHeaders(NextResponse.redirect(decision.url));
  }

  // Session-first (persistLocale in src/i18n): the profile locale on the token
  // rewrites a stale IGRP_LOCALE cookie. A token read that throws must not
  // block the request: it passes without the sync.
  let tokenLocale: unknown;
  try {
    tokenLocale = (await auth.getTokenFromRequest(request))?.locale;
  } catch {
    return nextWithPath();
  }
  return igrpSyncLocaleCookie(
    request,
    nextWithPath(),
    tokenLocale,
    LOCALE_SYNC,
  );
}

/**
 * Which requests wake the proxy.
 *
 * MUST be an object literal of string literals: Next reads `config` at BUILD
 * time by parsing this file, without running it. The previous
 * `export const { config } = auth;` could not be parsed, so Next silently fell
 * back to matching every path, static assets included (the build's
 * middleware-manifest showed `/:path*`).
 *
 * Same values as the framework default (`auth.config.matcher`). Matchers are
 * basePath-relative. Skips `/_next` and `favicon.ico` as whole segments, and
 * static assets by extension — not every path with a dot, so a page route like
 * `/users/john.doe` still goes through the proxy. A route handler outside
 * `/api` whose path ends in an asset extension (`/reports/q1.pdf`) skips it
 * too, so it must check the session itself. The fixed security headers come
 * from `next.config.ts` `headers()`, so they reach every path regardless.
 */
export const config = {
  matcher: [
    "/",
    "/((?!_next(?:/|$)|favicon.ico$|.*\\.(?:ico|png|jpe?g|gif|svg|webp|avif|bmp|css|js|mjs|map|json|txt|xml|webmanifest|woff2?|ttf|otf|eot|pdf|mp4|webm|mp3)$).*)",
    "/api/:path*",
  ],
};
