# AGENTS.md

Working agreement for coding agents in `@igrp/applications-center` — a Next.js 16 / React 19 App Router portal for managing applications, users, roles, permissions, departments, and menus against the IGRP Platform Access Management API.

Read this file first, then follow the pointers below into `docs/` for the area you are touching.

## Gates

Run before claiming work is done. `pnpm` only (Node >= 22); the full script list is in `package.json`.

| Command          | Why it matters                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------ |
| `pnpm check:ui`  | **Blocks merges.** Enforces the design-system rules below on `src/**/*.tsx`.               |
| `pnpm typecheck` | `typedRoutes` + `typedEnv` are on, so route strings and env reads are type-checked.        |
| `pnpm test`      | Vitest, single run.                                                                        |
| `pnpm lint`      | `biome check --write` — **mutates files**. Run it before staging, then re-check your diff. |

CI ([.gitlab-ci.yml](.gitlab-ci.yml)) runs `check-ui` as blocking and a `validate` job (`lint`, `typecheck`, `test`) as advisory (`allow_failure: true`) while pre-existing debt is cleared. Advisory is not permission to add debt — leave `validate` no worse than you found it.

## Architecture pointers

Each doc is the single source of truth for its area; this file does not restate them.

- Refactor v3: `docs/refactor/v3/` (spec aprovada, subprojetos, critérios).
- [src/lib/auth-instance.ts](src/lib/auth-instance.ts) holds the single `auth = withIGRPAuth(...)` instance (Edge-safe; only the proxy imports it directly). [src/lib/auth.ts](src/lib/auth.ts) re-exports it and adds the Node-side session helpers; app code imports from there. The auth provider is resolved from the `AUTH_PROVIDER` env var (`igrp-auth` / `keycloak` / `autentika` / `none`). `serverSession()` both returns the session and configures the IGRP access client (`igrpSetAccessClientConfig`) with the access token + `IGRP_ACCESS_MANAGEMENT_API` base URL — server actions and server components that call the access-management SDK depend on this side effect.
- [src/app/api/auth/[...nextauth]/route.ts](src/app/api/auth) exports `auth.GET/POST` as the NextAuth route handler.
- [src/proxy.ts](src/proxy.ts) (the Next 16 successor of `middleware.ts`) delegates the pass/redirect decision to `igrpMiddlewareDecision` (`@igrp/framework-next-auth/middleware`) and owns the response: in production it enforces `Content-Security-Policy` (per-request nonce; `IGRP_CSP_ENFORCE=false` switches to report-only). The fixed security headers (`X-Frame-Options`, HSTS, etc.) come from `next.config.ts` `headers()`. When `auth.isPreviewMode() || auth.isAuthDisabled()`, it answers `/api/auth/session` with `PREVIEW_SESSION_STUB`, and the bypass redirects come from `igrpMiddlewareDecision`. The proxy `config` is an object literal of string matchers (Next parses it at build time; see the comment there).
- Auth bypass (`isAuthBypass()` in `src/lib/utilities.ts`) returns `true` when `IGRP_PREVIEW_MODE=true` OR `AUTH_PROVIDER=none`. `getSession()` returns null in this case — keep this path working when touching auth.
- The session locale is read by `getSessionLocale` in [src/i18n/index.ts](src/i18n/index.ts), from the layout session (`getLayoutConfig()` in `src/lib/dal.ts`, `session.user.locale`).
- The proxy rewrites the `IGRP_LOCALE` cookie to the token's locale when they differ (FR-27, `igrpSyncLocaleCookie` from `@igrp/framework-next/i18n`). It reads the token with `auth.getTokenFromRequest`.

### i18n (`src/i18n/`)

next-intl 4 **without i18n routing** — no `[locale]` segment and no locale in URLs (HAProxy routes `/apps/[slug]`). Full guide: [docs/I18N.md](docs/I18N.md). Spec: `access-management/_specs/i18n/`.

- `index.ts` — `igrpDefineI18n(...)`: the enabled locales, the default locale, format regions, time zone, `clientNamespaces` (`auth`, `errors`), `getSessionLocale` and `persistLocale`. It is not Edge-safe: the proxy imports constants from `@igrp/framework-next/i18n`.
- `enabled-locales.ts` — `parseEnabledLocales` (`IGRP_ENABLED_LOCALES`) and `pickDefaultLocale`. Platform locales are `pt`, `en`, `fr`.
- `time-zone.ts` — `resolveTimeZone` (`IGRP_TIME_ZONE`, default `Atlantic/Cape_Verde`). Format regions come from `IGRP_FORMAT_LOCALES`.
- Locale resolution is the framework's (`igrpCreateRequestConfig`): session locale, then `IGRP_LOCALE` cookie, then `Accept-Language`, then the default (session-first, FR-27).
- `request.ts` — `getRequestConfig(igrpCreateRequestConfig(i18n, { pt, en, fr }))`.
- `messages/{pt,en,fr}.json` — one file per language, top-level namespace per feature, nested camelCase keys, ICU. `pt.json` is complete and types the keys (`global.d.ts`), so `tsc` fails on unknown keys. `en`/`fr` may be partial.
- `actions.ts` — `setLocale` server action (`igrpSetLocale`). [src/i18n/session-locale-switcher.tsx](src/i18n/session-locale-switcher.tsx) wraps `IGRPLocaleSwitcher` and calls next-auth `update({ locale })`. It is used in the `(invite)` layout.
- `server-error.ts` (`useServerErrorMessage`, `useErrorMessage`), `status.ts` (`useStatusLabel`) — translated error and status labels. Error copy for error pages: `src/lib/error-copy.ts`.
- `getClientAccess()` in `src/actions/access-client.ts` sends `Accept-Language` = resolved locale on every API call.
- `global-error.tsx` has no provider: it reads the cookie and uses an inline pt/en/fr table.
- Migrating a feature: move its strings to `pt.json` under the feature namespace, use `useTranslations`/`getTranslations`, make Zod schemas factories taking `t`, and run `pnpm lint:i18n` (`igrp-i18n check-catalogs` and `check-literals`), the hardcoded-string guard.

## Where code goes

- `src/app/` — routes only. `(auth)` public login/logout · `(igrp)` authenticated shell, containing `(home)` (dashboard, `/profile`, `/settings/*`) and `(generated)` (reserved for iGRP Studio output — hand-edits get overwritten) · `(invite)` public invite acceptance · `(my-app)` reserved for per-app subroutes mounted outside the middleware-protected tree · `api/{auth,health}`.
- `src/features/<domain>/` — the unit of organization (`accounts`, `applications`, `audit`, `branding`, `departments`, `files`, `menus`, `oauth-clients`, `permissions`, `profile`, `roles`, `service-accounts`, `settings`, `users`, `workspace`). A full domain carries `*-schemas.ts` (Zod v4, the source of truth for both form and API shapes), `use-<domain>.ts` (React Query hooks over server actions), `query-keys.ts` / `query-options.ts` / `prefetch.ts`, and `components/`. Thin domains share another's hooks (`profile` reuses `use-users.ts`) or are component-only; match the neighbours in the domain you are editing rather than forcing the full set.
- `src/actions/` — server actions, one file per resource, plus `src/actions/igrp/` for framework integration. They call `@igrp/platform-access-management-client-ts`, which is configured as a side effect of `serverSession()` — reach auth before the SDK call or it runs unconfigured.
- `src/lib/` — cross-cutting helpers. [dal.ts](src/lib/dal.ts) (`verifySession()`, request-scoped via React `cache`) is how pages assert auth; [auth-instance.ts](src/lib/auth-instance.ts) holds the single `withIGRPAuth` instance (`auth.ts` re-exports it and adds Node helpers); [utilities.ts](src/lib/utilities.ts) holds `isAuthBypass()` and `sanitizeCallbackUrl()`; `cn` comes from `@igrp/igrp-framework-react-design-system`.
- `src/components/` — shared UI. UI primitives come from the design system. Never run `npx shadcn add`.
- Aliases: `@/*` → `./src/*`, `@igrp/template-config` → `./src/igrp.template.config.ts`.

Preserve the auth-bypass path when touching anything above: `isAuthBypass()` is true when `IGRP_PREVIEW_MODE=true` or `AUTH_PROVIDER=none`, and the app must still render.

## UI — the IGRP design system

**Load-bearing.** `@igrp/igrp-framework-react-design-system` is a shadcn-based design system, not a separate kit. It ships `primitives/` (vanilla shadcn over Radix), `horizon/` (IGRP-branded wrappers), and `custom/` (composites) — so the `shadcn` skill's Critical Rules govern all UI here.

- Import UI from `@igrp/igrp-framework-react-design-system` (published package; there is no local design-system folder). Take tokens from its `/tokens` entry via `src/styles/globals.css`, never from a prebuilt `*/styles.css`.
- The full UI and permission rules are in [.agents/rules/ui.md](.agents/rules/ui.md) and [.agents/rules/permissions.md](.agents/rules/permissions.md).
- Reach for a **Horizon** component first (`IGRPButton`, `IGRPInputText`, `IGRPForm`, `IGRPFormField`, `IGRPDataTable`, `IGRPCard`, `IGRPModalDialog`, …), then a primitive, and only compose your own when neither exists.
- The design system is `0.3.0-next.*` (DS v3). Use `focus-visible:focus-ring` for focus styles and `text-link` for links.
- Use `Skeleton` for loading, `Badge` and semantic tokens for color, `gap-*` for spacing, `size-N` for equal dimensions, `Field`/`FieldGroup` for form layout, `Separator` for dividers.

[scripts/check-ui-rules.mjs](scripts/check-ui-rules.mjs) enforces the strict half of that on merge: `space-x/y-*`, raw color literals, `animate-pulse`, manual `dark:` color overrides, and `<hr>`/`border-t` dividers all fail; `w-N h-N` → `size-N` is reported only. Widen exemptions only for vendored code, via `exemptPathPrefixes` on the rule.

Consult the in-repo skills under [.claude/skills/](.claude/skills) (mirrored in `.agents/skills/`, pinned in [skills-lock.json](skills-lock.json)) before substantial work:

| Skill                         | Use when                                                                |
| ----------------------------- | ----------------------------------------------------------------------- |
| `shadcn`                      | Any UI work — its Critical Rules are this repo's UI rules.              |
| `frontend-design`             | Shaping a new surface or its visual direction.                          |
| `impeccable`                  | Auditing or polishing an existing surface.                              |
| `web-design-guidelines`       | Checking accessibility, responsiveness, and interaction defaults.       |
| `tanstack-query`              | Writing `use-<domain>.ts` hooks, query keys, prefetch, or invalidation. |
| `tanstack-table`              | Building `IGRPDataTable` columns or custom table logic.                 |
| `vercel-react-best-practices` | Tuning React 19 / Next.js rendering and performance.                    |
| `vercel-composition-patterns` | Refactoring a component API or composition.                             |
| `grill-me`                    | Stress-testing a plan before committing to it.                          |

## Data and errors

- Server → `src/actions/` → `@igrp/platform-access-management-client-ts`. Client → `@tanstack/react-query` via `use-<domain>.ts`.
- Forms → `react-hook-form` + `@hookform/resolvers` over the feature's Zod schema, wired by `IGRPForm`.
- Error routing splits on whether the page can exist without the data: throw to the route `error.tsx` for **page-critical** data (the primary query the page exists to show), and render `InlineError`/`Alert` with retry for **supplementary** data (dashboard favorites, recents) so one non-essential failure leaves the page standing.

## Conventions and gotchas

- Tests live in `src/__tests__/<domain>/`, mirroring the feature tree; a few pure-logic tests sit beside their module (`src/features/*/lib/*.test.ts`). Follow whichever pattern the module you are testing already uses.
- [vitest.config.ts](vitest.config.ts) inlines `@igrp/*` deps (they ship extensionless ESM imports Node's resolver rejects) and aliases `server-only` to a stub in `src/test-stubs/`. A new test importing a server module needs neither change — it is already handled.
- `optimizePackageImports` covers the IGRP, TanStack, `radix-ui`, `lucide-react`, and `shadcn` packages: keep named imports so they stay tree-shakable.
- `output: "standalone"` is what the [Dockerfile](Dockerfile) builds against — change one and change both.
- `next/image` hosts come from `NEXT_PUBLIC_IGRP_MINIO_URL` plus comma-separated `NEXT_PUBLIC_ALLOWED_DOMAINS`; an image from anywhere else fails at runtime, not at build.
- Biome (2-space indent) is the only formatter; `.editorconfig` and `biome.json` carry the settings.
- `src/temp/` holds scratch fixtures, not shipped code. Leave it out of imports.
- [CLAUDE.md](CLAUDE.md) is a one-line pointer to this file — keep the guidance here.
