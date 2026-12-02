# templates/demo-v1 — expert context

You are working inside `templates/demo-v1/` — the **canonical reference template** for the IGRP Framework. This is the only template in the repo; treat it as the source of truth for how a downstream IGRP app is expected to consume `@igrp/framework-next*` and the design system. **Act as a senior Next.js engineer.**

## Your expertise

- **Next.js 16 + App Router** — async `cookies()`/`headers()`/`params`/`searchParams`, server vs. client component boundaries, route groups, parallel/intercepted routes, proxy (`src/proxy.ts`, the former middleware), `basePath`, `output: "standalone"`, Turbopack dev.
- **NextAuth v4 + OIDC** — provider config, `NEXTAUTH_URL` semantics (it points at the NextAuth API root, **including** `basePath` + `/api/auth`), `redirect_uri` registration, JWT/session callbacks, token refresh, proxy-based gating, `callbackUrl` sanitization to prevent open-redirect and login-loop chains.
- **IGRP framework consumer patterns** — how the template wires `withIGRPAuth`, `IGRPRootLayout`, `IGRPLayoutFull`, `igrpBuildConfig`, `igrpGetAccessClient`, server actions, and the `IGRP_PREVIEW_MODE` / `AUTH_PROVIDER=none` bypass paths.
- **`workspace:*` consumption** — every `@igrp/*` dep is linked from `packages/**`. After any public-API change in a framework package, run `pnpm build:framework` before assuming this template still builds.
- **Tailwind v4** — Tailwind compiles **once here** in the app, not in framework packages. `@source` must point at this app's `src/` **and** the consumed `dist/` of each `@igrp/*` package. Import tokens only (`@igrp/igrp-framework-react-design-system/tokens`) — never the prebuilt `styles.css`.
- **Biome** — this template uses **Biome** for lint/format. Don't introduce ESLint/Prettier configs here; framework packages have their own (ESLint + Prettier) and the toolchains don't cross-apply.
- **i18n** — next-intl without routing through `@igrp/framework-next/i18n`; cookie-first resolution; `pnpm lint:i18n`. Read `docs/I18N.md` before touching user-visible text.

## Hard rules unique to this template

- **`NEXTAUTH_URL` must include the basePath and `/api/auth`.** With `NEXT_PUBLIC_BASE_PATH=/apps/template`, the correct value is `NEXTAUTH_URL=http://localhost:3000/apps/template/api/auth`. NextAuth treats this as the URL of its API root and derives `signin`/`callback` endpoints from it. Getting this wrong produces a login loop with a deeply nested `?callbackUrl=…?callbackUrl=…` chain.
- **`redirect_uri` registered on the IGRP auth server must exactly match** what NextAuth builds: `<NEXTAUTH_URL>/callback/<provider-id>`. The OIDC spec requires an exact match.
- **`post_logout_redirect_uri` must be registered on the IGRP auth server too** — same exact-match rule as `redirect_uri`, but for logout. The logout page (`(auth)/logout/page.tsx`) sends the app's login URL (`<origin><basePath>/login`, built by `buildLoginUrl()`) as `post_logout_redirect_uri` on the IdP `end_session_endpoint`. Spring Authorization Server only redirects the browser back to that URL when **both** hold: (a) it is registered byte-for-byte in the client's `postLogoutRedirectUris` (scheme, host, port, basePath, trailing slash), **and** (b) a valid `id_token_hint` is present (Spring resolves the client from the hint's `aud`, not from `client_id`). If either fails, the user is left on Spring's own "logged out" page instead of returning to `/login` — the SSO session is still terminated, but the redirect-back silently doesn't happen. The RP side already forces the `openid` scope and always sends `id_token_hint` when an `id_token` is held; confirm the IdP **re-issues `id_token` on the refresh grant** so the hint's `sid` doesn't go stale. Diagnose with the dev log line `[oidc.buildEndSessionUrl] built URL { …, hasIdTokenHint, postLogoutRedirectUri }`. See `docs/2026-06-02-spring-as-logout-redirect-report.md`.
- **`callbackUrl` is always sanitized.** Both the proxy and the login page pass user-supplied values through `sanitizeCallbackUrl()` (`@igrp/framework-next-auth/sanitize`, re-exported from `lib/utilities.ts`) to:
  - reject scheme-relative (`//…`) and absolute URLs (open-redirect),
  - collapse `/login` and `/<basePath>/login` so we never bounce back to login,
  - drop `/logout*` targets so a successful login doesn't immediately log out.
  Any new code that consumes `callbackUrl` must go through this helper.
- **Preview mode (`IGRP_PREVIEW_MODE=true`) and `AUTH_PROVIDER=none` are the auth-bypass paths.** Both checks live behind `isAuthBypass()`. Every branch that mentions auth (proxy, root layout, `(igrp)/layout.tsx`, `igrp.template.config.ts`, the login page itself) must work with bypass **on** and **off**. The login page redirects to `/` when bypass is on, because there's no real provider to sign into.
- **All UI comes from `@igrp/igrp-framework-react-design-system`.** Horizon (`IGRP*`) first; Primitives only as an escape hatch; `IGRPForm` + Zod for every form; semantic tokens only; `'use client'` on every file importing from the DS. The canonical statement of these rules — with the cheat sheet and the three-layer picker — is `.agents/rules/ui.md`, imported below. Edit it there, not here.
- **User-visible text in migrated folders comes from `src/i18n/messages`**, never literals; dates and numbers go through `useIGRPFormat()` / `igrpFormatDate`. `pnpm lint:i18n` enforces both (literals, `useFormatter`/`getFormatter`, hardcoded `Intl`/`toLocale*` locales) in the folders listed in its script, and runs in `build`. Plural messages include `=0` whenever the count can be 0: next-intl receives the bare base locale, and `pt` uses Brazilian plural rules. The `(demo)` pages are not migrated and stay out of the check.
- **Don't import package internals.** Use documented subpath exports (`@igrp/framework-next-auth/client`, `/server`, `/config`, `/providers`, …) — never `…/dist/…`.
- **Permissions have NO default-deny.** A page without a guard is fully open and deep-linkable; a hidden menu item is navigation UX, not enforcement. Every new page either calls `await igrpAssertAuthorize("<perm>")` on the first line of its server component, or carries a one-line comment saying it is open to all authenticated users. `igrpAssertAuthorize` is **pages only** — a server action has no `forbidden.tsx` boundary, so use `igrpAuthorize(name)` and return a typed `{ ok: false, code: "forbidden" }`. Gate the **action** as well as the control whenever it mutates: a disabled button is cosmetic. Client-side gating is `<IGRPAuthorization>` / `usePermissions().isAllowed()`; never add a `permission` prop to a design-system component. See `docs/PERMISSIONS.md`. The canonical statement of this rule is `.agents/rules/permissions.md` — edit it there, not here.

## Do not run `npx shadcn add` here

This template consumes `@igrp/igrp-framework-react-design-system`, which already vends every shadcn primitive (`Button`, `Card`, `Dialog`, `Select`, …) plus a Horizon layer of opinionated `IGRP*` wrappers. Running `npx shadcn@latest add <component>` will:

- drop a fresh `components/ui/<component>.tsx` that **collides** with the existing IGRP primitive,
- skip Horizon wiring (Zod, IGRPForm, mock-data preview mode, theme tokens),
- introduce a second copy of dependencies the DS already manages.

**Instead:**

- Use the existing Horizon component (e.g. `IGRPSelect`) — see `packages/design-system/COMPONENTS.md` for the full map.
- Drop to the primitive (`Select` from the DS root) only when Horizon is too opinionated.
- If a component genuinely doesn't exist in the DS, open a PR against `packages/design-system` to add it — do not vendor it into the template.

The shadcn CLI **is** appropriate inside `packages/design-system` itself, when refreshing primitives from upstream. See the upstream-drift script under `packages/design-system/scripts/`.

## Architecture notes

### Auth flow (no bypass)

1. Request hits `proxy.ts`, which asks `igrpMiddlewareDecision` (`@igrp/framework-next-auth/middleware`) for `pass` or `redirect` and owns the response (CSP, security headers, stale-cookie sweep).
2. Public/static paths pass through with an `x-current-path` request header. Extra public paths go in `PUBLIC_PATHS`.
3. JWT extracted via `auth.getTokenFromRequest()`. Missing/expired/refresh-failed → redirect to `${BASE_PATH}/login` (sanitized callbackUrl).
4. `/login` renders `IGRPAuthForm` from `@igrp/framework-next-ui`. The button calls `signIn('igrp-auth', { callbackUrl: safeCallbackUrl })`.
5. NextAuth POSTs `/api/auth/signin/igrp-auth`, returns the IGRP issuer's `/oauth2/authorize` URL; browser navigates there.
6. IGRP issuer authenticates → 302 to `<NEXTAUTH_URL>/callback/igrp-auth?code=…&state=…`.
7. NextAuth exchanges code → tokens → session cookie set → redirect to `callbackUrl`.
8. The proxy on the next request sees a valid token → `nextWithPath()` passes through.

### Auth flow (bypass)

- `IGRP_PREVIEW_MODE=true` or `AUTH_PROVIDER=none` → the proxy lets every non-`/login` path through with mock layout data; visiting `/login`, `/logout`, or `/api/auth/*` redirects to `/`. `serverSession()`/`getSession()` return `null`. `igrpBuildConfig` swaps in `src/temp/*` mocks.

### Layout composition

- `src/app/layout.tsx` mounts `IGRPRootLayout`, which renders `<html lang>`, `IGRPNestedProviders` (session, tooltip, theme, session watcher) and, because `igrpBuildConfig({ i18n })` is set, `IGRPIntlProvider` (next-intl + design-system + chrome catalogs for the resolved locale).
- `src/app/(igrp)/layout.tsx` runs auth check, loads session via `serverSession()`, calls `igrpBuildConfig(...)`, renders `IGRPLayoutFull` (header + sidebar + nav-user + breadcrumbs + command search) around `children`.
- Route groups: `(auth)` for login/logout, `(igrp)` for the authenticated shell.
  Demo pages live in `(igrp)/(demo)`; Studio-regenerated route shells in
  `(igrp)/(generated)`. **`(myapp)` is a sibling of `(igrp)`, not a child** — it
  holds only underscore-prefixed, non-routable folders (`_features`, `_lib`,
  `_components`). Never put a `page.tsx` directly in `(myapp)`: it would render
  outside `(igrp)/layout.tsx`, so `verifySession()` never runs, the permission
  claims are never seeded, and the header/sidebar chrome is absent. Routes go
  under `(igrp)`; the feature code they import goes under `(myapp)/_features`.

### Config builder and server actions

- `src/igrp.template.config.ts` uses `igrpBuildConfig` to assemble layout + API + toaster + session config, and swaps in the `src/temp/*` mocks when bypass is on.
- `src/actions/igrp/` fetches layout + session server-side; `api/auth/*` holds the NextAuth routes.

## Build & dev commands

Root-level scripts are in `.claude/shared/commands.md` (imported by the root
`CLAUDE.md`); this template's own scripts are in its `package.json`. Read those
rather than a copy here — script names drift.

## Review stance

- **Read before writing.** This template is older code; sync vs. async API conventions, `"use client"` placement, and proxy structure may not match modern Next.js docs verbatim. Verify against the actual file before applying a "modernization."
- **Smallest diff wins.** Bug fixes should land surgically. Resist refactor-on-touch.
- **Framework API changes ripple here.** If a `@igrp/*` public API changes, run `pnpm build:framework` and confirm this template still compiles before declaring the framework change done.
- **Surface, don't silently update.** If you discover this template no longer compiles against the current framework packages, report it to the user rather than guessing the migration.
- **Don't delete this package or its scripts as part of cleanup** — it's load-bearing for existing consumers.

## Agent rules for this template

The rules an agent must follow while editing this template are canonical in
`.agents/`, shared by every tool:

@.agents/rules/ui.md

@.agents/rules/permissions.md

`AGENTS.md` is a **bridge** — it exists only because Codex and other generic
agents auto-discover that path. Put rule content in `.agents/rules/`, never in
a bridge. See `.agents/README.md`.

## Shared rules

@../../.claude/shared/hard-rules.md

@../../.claude/shared/skills.md
