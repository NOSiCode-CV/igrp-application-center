import { redirect } from "next/navigation";

import { withIGRPAuth } from "@igrp/framework-next-auth/config";

/*
 * PROXY MODULE — `src/proxy.ts` imports this. Keep it to the auth instance:
 * the proxy runs before every request, so it should not load the server
 * session helpers or `@igrp/framework-next` (its access-client store).
 *
 * App code should keep importing from `@/lib/auth`, which re-exports `auth`
 * and adds the server session helpers. Only the proxy imports this file.
 */

/**
 * Minimal session shape used in bypass mode (IGRP_PREVIEW_MODE or
 * AUTH_PROVIDER=none). Covers only the fields layouts/actions read; callers
 * cast to their concrete session type. Single source of truth — do not inline.
 */
export const PREVIEW_SESSION_STUB = {
  user: { name: "Preview User", email: "preview@example.com" },
  accessToken: "preview-token",
  expires: "9999-12-31T23:59:59.999Z",
} as const;

/**
 * Optional explicit NextAuth session-cookie lifetime, in seconds. Align this to
 * your IdP's refresh-token lifetime so the session cookie expires with the
 * refresh token instead of lingering for NextAuth's ~30-day default. Unset (or
 * non-numeric / <= 0) leaves the NextAuth default in place — no behavior change.
 */
function getSessionMaxAge(): number | undefined {
  const raw = process.env.IGRP_SESSION_MAX_AGE?.trim();
  if (!raw) return undefined;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

const sessionMaxAge = getSessionMaxAge();

/**
 * Central IGRP auth instance.
 *
 * - Provider is resolved automatically from AUTH_PROVIDER env var (igrp-auth / none).
 *   To use a custom provider, pass a Provider object: `provider: GitHubProvider({ ... })`.
 * - All auth boilerplate (authOptions, route handler, proxy decision, session helpers) is provided.
 *
 * Usage:
 *   Route handler  → export const { GET, POST } = auth;
 *   Proxy          → src/proxy.ts calls igrpMiddlewareDecision(request, auth, …)
 *   Server action  → const session = await auth.serverSession();
 *   Layout         → const session = await auth.getSession();
 */
export const auth = withIGRPAuth({
  onSessionExpired: () => redirect("/logout"),
  // Explicit session lifetime when IGRP_SESSION_MAX_AGE is set; otherwise omit
  // so withIGRPAuth keeps NextAuth's default (no `session` override).
  ...(sessionMaxAge ? { session: { maxAge: sessionMaxAge } } : {}),
  // Point NextAuth at our custom sign-in page so its internal "needs sign-in"
  // redirects (e.g. when a future caller uses `useSession({ required: true })`)
  // land on /login instead of the framework default page.
  //
  // NextAuth uses this value verbatim as a `Location`, so it must carry the
  // basePath: a bare "/login" sent every NextAuth error redirect (including a
  // failed silent SSO attempt, `?error=Callback`) to `<origin>/login` — a 404
  // under a basePath.
  pages: { signIn: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/login` },
});
