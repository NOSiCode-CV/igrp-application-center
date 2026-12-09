// The real framework decision (igrpMiddlewareDecision) runs against a mocked
// auth instance. IS_PRODUCTION and BASE_PATH are read at import time, so each
// test loads the proxy fresh through load().
const auth = vi.hoisted(() => ({
  isAuthDisabled: vi.fn(() => false),
  isPreviewMode: vi.fn(() => false),
  getTokenFromRequest: vi.fn(),
  isTokenExpiredOrFailed: vi.fn(() => false),
  isEndedByHostLogout: vi.fn(() => false),
  resolveAppUrl: vi.fn(
    (path: string, request: Request) => new URL(path, request.url),
  ),
  getLoginRedirectUrl: vi.fn(
    (request: Request) => new URL("/login", request.url),
  ),
  config: {},
}));
vi.mock("@/lib/auth-instance", () => ({ auth }));
vi.mock("@/lib/logout-pending", () => ({
  LOGOUT_PENDING_COOKIE: "logout_pending",
}));

import { NextRequest } from "next/server";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const load = async () => {
  vi.resetModules();
  return (await import("@/proxy")).proxy;
};

const req = (path: string, cookies: Record<string, string> = {}) => {
  const r = new NextRequest(new URL(`http://localhost${path}`));
  for (const [k, v] of Object.entries(cookies)) r.cookies.set(k, v);
  return r;
};

beforeEach(() => {
  vi.clearAllMocks();
  auth.isAuthDisabled.mockReturnValue(false);
  auth.isPreviewMode.mockReturnValue(false);
  auth.isTokenExpiredOrFailed.mockReturnValue(false);
  auth.isEndedByHostLogout.mockReturnValue(false);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("proxy auth gate", () => {
  it("in bypass mode redirects /login to /", async () => {
    auth.isPreviewMode.mockReturnValue(true);
    const res = await (await load())(req("/login"));
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get("location") ?? "").pathname).toBe("/");
  });

  it("redirects to /login when no token on a protected route", async () => {
    auth.getTokenFromRequest.mockResolvedValue(null);
    const res = await (await load())(req("/settings/users"));
    expect(res.headers.get("location")).toContain("/login");
  });

  it("passes a valid token through without redirecting", async () => {
    auth.getTokenFromRequest.mockResolvedValue({ sub: "u1" });
    const res = await (await load())(req("/settings/users"));
    expect(res.headers.get("location")).toBeNull();
  });

  it("sends a session another co-hosted app logged out to /login?reason=session_ended", async () => {
    auth.getTokenFromRequest.mockResolvedValue({ sub: "u1" });
    auth.isEndedByHostLogout.mockReturnValue(true);
    const res = await (await load())(req("/settings/users"));
    const location = new URL(
      res.headers.get("location") ?? "",
      "http://localhost",
    );
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("reason")).toBe("session_ended");
  });

  it("sends a protected route with a logout pending to /login", async () => {
    auth.getTokenFromRequest.mockResolvedValue({ sub: "u1" });
    const res = await (await load())(
      req("/settings/users", { logout_pending: "1" }),
    );
    expect(new URL(res.headers.get("location") ?? "").pathname).toBe("/login");
  });
});

// Session-first: the token's locale (the user's profile) rewrites a stale
// IGRP_LOCALE cookie, so sessionless pages (login after logout) follow it.
describe("locale cookie", () => {
  const withToken = async (locale: string, cookie?: string) => {
    auth.getTokenFromRequest.mockResolvedValue({ sub: "u1", locale });
    return (await load())(
      req("/settings/users", cookie ? { IGRP_LOCALE: cookie } : {}),
    );
  };

  it("syncs the cookie to the token locale", async () => {
    const res = await withToken("en", "pt");
    expect(res.headers.get("location")).toBeNull();
    expect(res.cookies.get("IGRP_LOCALE")?.value).toBe("en");
  });

  it("normalizes a regional token locale", async () => {
    const res = await withToken("pt-CV");
    expect(res.cookies.get("IGRP_LOCALE")?.value).toBe("pt");
  });

  it("ignores an unsupported token locale", async () => {
    const res = await withToken("de", "fr");
    expect(res.cookies.get("IGRP_LOCALE")).toBeUndefined();
  });
});

describe("security headers (production)", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production");
    auth.getTokenFromRequest.mockResolvedValue({ sub: "u1" });
  });

  it("enforces the CSP with the default policy", async () => {
    const res = await (await load())(req("/settings/users"));
    expect(res.headers.get("Content-Security-Policy")).toContain(
      "default-src 'self'",
    );
    expect(res.headers.get("Content-Security-Policy-Report-Only")).toBeNull();
  });

  it("falls back to report-only with IGRP_CSP_ENFORCE=false", async () => {
    vi.stubEnv("IGRP_CSP_ENFORCE", "false");
    const res = await (await load())(req("/settings/users"));
    expect(res.headers.get("Content-Security-Policy")).toBeNull();
    expect(res.headers.get("Content-Security-Policy-Report-Only")).toContain(
      "default-src 'self'",
    );
  });

  it("puts a fresh nonce in the CSP and forwards it to the render", async () => {
    const proxy = await load();
    const [a, b] = await Promise.all([
      proxy(req("/settings/users")),
      proxy(req("/settings/users")),
    ]);
    // NextResponse.next() exposes forwarded request headers under this prefix.
    const nonce = a.headers.get("x-middleware-request-x-nonce");
    expect(nonce).toBeTruthy();
    const csp = a.headers.get("Content-Security-Policy");
    expect(csp).toContain(`'nonce-${nonce}'`);
    expect(a.headers.get("x-middleware-request-content-security-policy")).toBe(
      csp,
    );
    expect(b.headers.get("x-middleware-request-x-nonce")).not.toBe(nonce);
  });

  it("builds image sources from MinIO, bare domains and URLs", async () => {
    vi.stubEnv("NEXT_PUBLIC_IGRP_MINIO_URL", "https://minio.example/");
    vi.stubEnv(
      "NEXT_PUBLIC_ALLOWED_DOMAINS",
      "cdn.example, http://img.example",
    );
    const res = await (await load())(req("/settings/users"));
    const img = res.headers
      .get("Content-Security-Policy")
      ?.match(/img-src[^;]*/)?.[0];
    expect(img).toBe(
      "img-src 'self' data: blob: https://minio.example https://cdn.example http://cdn.example http://img.example",
    );
  });

  it("sets no CSP outside production", async () => {
    vi.stubEnv("NODE_ENV", "test");
    const res = await (await load())(req("/settings/users"));
    expect(res.headers.get("Content-Security-Policy")).toBeNull();
    expect(res.headers.get("Content-Security-Policy-Report-Only")).toBeNull();
  });
});
