# SP0 · Fechar a atualização — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deixar a app coerente depois do alinhamento com o template v3: instruções de agente da app, idioma guardado no perfil, testes que descrevem o código que existe, e os quatro gates verdes.

**Architecture:** O commit `a1ed608` trouxe a casca do template (Next 16, `proxy.ts`, login/logout, i18n). Este plano mantém essa casca e repõe por cima só o que é da app: as regras de agente, o idioma «primeiro a sessão» (FR-27) e os testes, que passam a testar a casca nova. Nenhum ecrã muda.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, next-intl 4, `@igrp/framework-next*` 0.3.0-next.1, Vitest 5 + Testing Library, Biome.

**Spec:** [../requirements.md](../requirements.md) §7 «SP0 · Fechar a atualização» (decisões D1 e D5 aprovadas a 03/12/2026), com [../validation.md](../validation.md) «SP0». Spec de i18n da app: `access-management/_specs/i18n/requirements.md` (raiz do workspace), FR-27.

**Ramo:** `refactor/app-center-v3-sp0`, cortado de `refactor/app-center-v3` (D7). Todos os caminhos abaixo são relativos a `access-management/frontend/application-center/`.

## Global Constraints

- `@igrp/*` em `0.3.0-next.*`; `@tanstack/react-table` `9.3.1`; Next.js `16.4.6`; Node `>=24.22.2`; `pnpm` `12.15.0`. Nenhuma dependência nova.
- Texto do utilizador só em `src/i18n/messages/pt.json` (e `en`/`fr` quando existirem); plurais com `=0`.
- O modo de pré-visualização (`IGRP_PREVIEW_MODE=true`, `AUTH_PROVIDER=none`) tem de continuar a abrir a app.
- `callbackUrl` passa sempre por `sanitizeCallbackUrl()`.
- Gates: `pnpm check:ui`, `pnpm typecheck`, `pnpm test`, `pnpm lint`. `pnpm lint` (Biome `--write`) não pode deixar mudanças em `docs/`, `README.md` nem `CLAUDE.md`: reverter com `git checkout -- docs README.md CLAUDE.md` antes de cada commit.
- Commits só neste ramo; nenhum MR para `development`; sem bump do ponteiro na raiz.
- Mensagens de commit terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Utilizador com sessão muda o idioma → fica gravado no perfil, e numa sessão nova noutro browser a app abre nesse idioma (Task 3, teste `syncs the cookie to the token locale`).
2. Pré-visualização ligada → mudar o idioma não chama a API e só muda o cookie (Task 3, teste `bypass changes only the cookie`).
3. Link de outro site para `/login?reason=session_ended` → mostra o login normal, não termina a sessão (Task 5).
4. Logout noutra app do mesmo host → o pedido seguinte a uma rota protegida vai para `/login?reason=session_ended` (Task 4).
5. Formulário com campo obrigatório vazio: o erro aparece ao sair do campo, não a cada tecla (Task 6).

## Decisões deste plano (Rulings)

- **Login e logout seguem o template.** A casca do template trata a CSRF de outra forma (`classifyLogoutEntry` em `src/lib/logout-entry.ts`): uma chegada de outro site vê o login normal em vez de pedir confirmação. É tão segura como a da app e vem do framework, por isso os testes passam a descrevê-la. Custo se errado: repor `sessionEndNeedsConfirm` de `62ad4f1:src/app/(auth)/login/page.tsx`.
- **O fim de sessão por logout do host passa a ser do proxy.** `igrpMiddlewareDecision` já redireciona com `logoutPendingCookie` e `isEndedByHostLogout`; o callback de sessão da app (`endTerminatedSession`) saiu com o template. Os 2 testes desse callback são apagados e o comportamento passa a ser testado no proxy (Task 4).
- **O idioma volta a ser «primeiro a sessão»** (FR-27 da spec de i18n aprovada), revertendo a escolha do template. Custo se errado: tirar `persistLocale` e o `igrpSyncLocaleCookie`.
- **D1 sem `IGRPForm`.** A app ainda não usa `IGRPForm` (13 formulários com `useForm`). Aplicar D1 aqui é usar o `mode` do DS (`"onTouched"`). A troca para `IGRPForm` é dos subprojetos dos ecrãs. Ficam de fora `branding-screen.tsx` (pré-visualização ao vivo, SP-Marca) e `invite-otp-step.tsx` (o campo muda com D3, SP4).

---

### Task 1: Instruções de agente da app (D5)

**Files:**
- Modify: `CLAUDE.md`, `AGENTS.md`
- Create: `.agents/rules/ui.md`, `.agents/rules/permissions.md`

**Interfaces:**
- Produces: `AGENTS.md` como fonte única das regras da app; `CLAUDE.md` com uma linha que aponta para ele.

- [ ] **Step 1: Repor `CLAUDE.md` da app** com o conteúdo de `git show 62ad4f1:CLAUDE.md` (uma linha que aponta para `AGENTS.md`).
- [ ] **Step 2: Repor `AGENTS.md`** com `git show 62ad4f1:AGENTS.md` e atualizá-lo:
  - `src/middleware.ts` → `src/proxy.ts`, que delega em `igrpMiddlewareDecision` (`@igrp/framework-next-auth/middleware`) e trata CSP e cabeçalhos de segurança.
  - Next.js 15 → 16; DS → `0.3.0-next.*` (DS v3), com `focus-visible:focus-ring` e `text-link`.
  - Tirar a frase sobre `MIGRATED_FOLDERS` e `literal-strings.test.ts`; o guarda é `pnpm lint:i18n` (`igrp-i18n check-literals`).
  - Na secção UI, apontar para `.agents/rules/ui.md` e `.agents/rules/permissions.md`.
  - Acrescentar em «Architecture pointers» a linha: «Refactor v3: `docs/refactor/v3/` (spec aprovada, subprojetos, critérios).»
- [ ] **Step 3: Copiar as regras do template** de `../../../shared/frontend/nextjs/templates/demo-v1/.agents/rules/ui.md` e `permissions.md` para `.agents/rules/`, sem mudar o conteúdo.
- [ ] **Step 4: Verificar que cada caminho citado existe**

Run: `node -e "const fs=require('fs');for(const f of ['AGENTS.md','CLAUDE.md']){for(const m of fs.readFileSync(f,'utf8').matchAll(/\]\(([^)#:]+)\)/g)){if(!fs.existsSync(m[1]))console.log(f,'missing',m[1])}}"`
Expected: sem saída.

- [ ] **Step 5: Commit** — `docs(agents): restore the app's agent rules over the template's`

### Task 2: Restos do template

**Files:**
- Delete: `vitest.config.mts`, `src/app/(igrp)/_page.tsx`, `src/components/home-overview.tsx`, `src/components/copy-button.tsx`
- Modify: `src/i18n/messages/pt.json`, `en.json`, `fr.json` (apagar o namespace `home`)
- Test: `src/__tests__/i18n/catalogs.test.ts` (já existe)

- [ ] **Step 1: Correr o teste que falha** — Run: `npx vitest run src/__tests__/i18n/catalogs.test.ts` · Expected: FAIL em `pt holds no English copy` com `home.layers.middleware.name: Proxy`.
- [ ] **Step 2: Apagar os quatro ficheiros e o namespace `home`** nos três catálogos (só esse namespace; `common.actions.home` fica).
- [ ] **Step 3: Verificar** — Run: `npx vitest run src/__tests__/i18n/catalogs.test.ts && npx tsc --noEmit` · Expected: PASS; o typecheck só com os 2 erros de `src/__tests__/middleware/` (resolvidos na Task 4).
- [ ] **Step 4: Commit** — `chore: drop the template's demo home and the second vitest config`

### Task 3: Idioma «primeiro a sessão» (FR-27)

**Files:**
- Modify: `src/i18n/index.ts`, `src/proxy.ts`
- Test: `src/__tests__/i18n/actions.test.ts` (já existe), `src/__tests__/proxy/proxy.test.ts` (criado na Task 4; os casos de idioma ficam aqui)

**Interfaces:**
- Consumes: `updateCurrentUserLocale(locale: string): Promise<void>` de `@/actions/access-client`; `serverSession()` de `@/lib/auth`; `isAuthBypass()` de `@/lib/utilities`; `resolveTimeZone(raw: string | undefined): string` de `./time-zone`; `igrpSyncLocaleCookie` de `@igrp/framework-next/i18n`.
- Produces: `i18n.persistLocale(locale): Promise<boolean>` — `false` sem sessão ou em pré-visualização, `true` depois de gravar; um erro da API propaga, e `igrpSetLocale` responde 500 sem escrever o cookie.

- [ ] **Step 1: Correr os testes que falham** — Run: `npx vitest run src/__tests__/i18n/actions.test.ts` · Expected: FAIL em `signed-in change saves to the profile` e `API failure changes nothing`.
- [ ] **Step 2: Repor em `src/i18n/index.ts`** o `persistLocale` e o `timeZone: resolveTimeZone(process.env.IGRP_TIME_ZONE)` de `git show 62ad4f1:src/i18n/index.ts`, mantendo do template `locales` (`IGRP_ENABLED_LOCALES`), `formatLocales`, `clientNamespaces` e `getSessionLocale`. O `import()` de `@/actions/access-client` continua preguiçoso (ciclo de carregamento). Atualizar o comentário: a app é «primeiro a sessão».
- [ ] **Step 3: Em `src/proxy.ts`**, no fim de `handleRequest`, trocar `return nextWithPath()` por:
  `const token = await auth.getTokenFromRequest(request);`
  `return igrpSyncLocaleCookie(request, nextWithPath(), token?.locale, LOCALE_SYNC);`
  com, no topo do ficheiro, `const LOCALE_SYNC = { locales: IGRP_LOCALES, resolution: "session-first" as const };` e `IGRP_LOCALES`, `igrpSyncLocaleCookie` importados de `@igrp/framework-next/i18n` (Edge-safe), nunca de `@/i18n` (como em `62ad4f1:src/middleware.ts`, linhas 127–129 e 281–286). Apagar o comentário «this app is cookie-first».
- [ ] **Step 4: Verificar** — Run: `npx vitest run src/__tests__/i18n` · Expected: PASS.
- [ ] **Step 5: Commit** — `fix(i18n): save the language to the profile again (FR-27)`

### Task 4: Testes do proxy no lugar dos do middleware

**Files:**
- Create: `src/__tests__/proxy/proxy.test.ts`
- Delete: `src/__tests__/middleware/middleware.test.ts`, `src/__tests__/middleware/path-predicates.test.ts`
- Modify: `src/__tests__/lib/auth-instance.test.ts` (apagar o `describe("session callback: logout termination")`)

**Interfaces:**
- Consumes: `proxy(request: NextRequest): Promise<NextResponse>` e `config` de `@/proxy`; Task 3.

- [ ] **Step 1: Escrever `proxy.test.ts`** a partir de `src/__tests__/middleware/middleware.test.ts`, com os mesmos mocks de `@/lib/auth-instance` e `@/lib/logout-pending`, chamando `proxy` em vez de `middleware`. Casos, com os valores do teste antigo:
  - `in bypass mode redirects /login to /`
  - `redirects to /login when no token on a protected route`
  - `passes a valid token through without redirecting`
  - `sends a session another co-hosted app logged out to /login?reason=session_ended`
  - `sends a protected route with a logout pending to /login`
  - `syncs the cookie to the token locale` (cookie `IGRP_LOCALE=pt`, token `locale: "en"` → resposta com `IGRP_LOCALE=en`)
  - `normalizes a regional token locale` (`pt-CV` → `pt`) e `ignores an unsupported token locale` (`de` → cookie intacto)
  - os 5 casos de `security headers (production)` (HSTS, CSP aplicada, nonce novo reencaminhado, `IGRP_CSP_ENFORCE=false` → report-only, fontes de imagem de domínios e URLs)
- [ ] **Step 2: Apagar** os dois ficheiros de `src/__tests__/middleware/` e os 2 testes de fim de sessão em `auth-instance.test.ts` (o comportamento está agora nos dois casos de logout do Step 1).
- [ ] **Step 3: Verificar** — Run: `npx vitest run src/__tests__/proxy src/__tests__/lib/auth-instance.test.ts && npx tsc --noEmit` · Expected: PASS; typecheck sem erros.
- [ ] **Step 4: Commit** — `test(proxy): cover the auth gate, locale sync and security headers`

### Task 5: Login e logout com a CSRF do template

**Files:**
- Modify: `src/__tests__/app/login-page.test.tsx` (bloco `login page session_ended CSRF gate`)
- Create: `src/__tests__/lib/logout-entry.test.ts`
- Delete: `src/__tests__/app/logout-page.test.tsx`

**Interfaces:**
- Consumes: `classifyLogoutEntry(h: Headers): "auto" | "auto-if-session-dead" | "confirm"` de `@/lib/logout-entry`; `AuthPage` de `@/app/(auth)/login/page`; `SessionEndedCompletion` de `./session-ended-completion`.

- [ ] **Step 1: `logout-entry.test.ts`** — uma tabela com `it.each`:
  - `sec-fetch-site: same-origin` → `"auto"`
  - sem cabeçalho, `referer` do mesmo `host` → `"auto"`; com `x-forwarded-host` igual ao host do `referer` → `"auto"`
  - `sec-fetch-site: none` → `"auto-if-session-dead"`; sem cabeçalho nem `referer` → `"auto-if-session-dead"`
  - `cross-site`, `same-site`, ou `referer` de outro host → `"confirm"`; `referer` inválido sem cabeçalho → `"confirm"`
- [ ] **Step 2: Reescrever o bloco CSRF de `login-page.test.tsx`**: com `reason: "session_ended"`, `cross-site` e `same-site` devolvem a página de login (o elemento não é `SessionEndedCompletion`); `same-origin`, `none` e `null` devolvem `SessionEndedCompletion`. Apagar os testes que dependiam de `getAccessToken`/`isEndedByHostLogout` na página.
- [ ] **Step 3: Apagar `logout-page.test.tsx`**: a página é agora um componente cliente do template; a decisão que ela testava está no Step 1.
- [ ] **Step 4: Verificar** — Run: `npx vitest run src/__tests__/app src/__tests__/lib` · Expected: PASS.
- [ ] **Step 5: Commit** — `test(auth): describe the template's CSRF handling on login and logout`

### Task 6: Validação dos formulários como no DS (D1)

**Files:**
- Modify (`mode: "onTouched"` no `useForm`): `src/features/applications/components/app-form.tsx`, `departments/components/dept-form-dialog.tsx`, `menus/components/menu-form-dialog.tsx`, `oauth-clients/components/oauth-client-create.tsx`, `oauth-clients/components/oauth-client-detail.tsx`, `roles/components/role-form-dialog.tsx`, `service-accounts/components/service-account-identity-card.tsx`, `service-accounts/components/wizard/service-account-wizard.tsx`, `service-accounts/components/wizard/wizard-identity-step.tsx`, `users/components/invite/invite-email-step.tsx`, `users/components/user-invite-dialog.tsx` (todos em `src/features/`)
- Test: `src/__tests__/departments/components/dept-form-dialog.test.tsx` (ou o teste do formulário de departamento que já existe)

- [ ] **Step 1: Escrever o teste** `shows the required error on blur, not while typing`: abre o diálogo de novo departamento, foca «Nome», sai sem escrever → aparece «Indique o nome do departamento.» (texto atual do catálogo para o campo); escreve uma letra no «Código» sem sair → nenhum erro novo nesse campo.
- [ ] **Step 2: Correr e ver falhar** — Expected: FAIL (hoje `mode: "onChange"` mostra o erro a cada tecla).
- [ ] **Step 3: Pôr `mode: "onTouched"`** nos 11 `useForm` da lista; não mexer em `branding-screen.tsx` nem `invite-otp-step.tsx`.
- [ ] **Step 4: Verificar** — Run: `npx vitest run src/__tests__` · Expected: os testes de formulário passam; se um teste esperava erro a cada tecla, muda para esperar o erro depois de `userEvent.tab()`.
- [ ] **Step 5: Commit** — `refactor(forms): validate on blur like the DS v3 (D1)`

### Task 7: Gates e entrega

- [ ] **Step 1: Correr os gates** — Run: `pnpm check:ui && pnpm typecheck && pnpm lint && pnpm test` · Expected: tudo verde, exceto os 16 testes da marca (`src/__tests__/branding/`), que são do SP-Marca.
- [ ] **Step 2: Reverter o Biome fora de `src`** — Run: `git checkout -- docs README.md CLAUDE.md` e confirmar que `CLAUDE.md` continua o da Task 1.
- [ ] **Step 3: Pré-visualização** — `IGRP_PREVIEW_MODE=true pnpm dev`, abrir `/`, `/settings/users` e `/login` (redireciona para `/`); consola sem erros.
- [ ] **Step 4: Marcar os critérios SP0** em `docs/refactor/v3/validation.md` e fazer commit — `docs(refactor): SP0 done`.
- [ ] **Step 5: Push e MR** — `git push -u origin refactor/app-center-v3-sp0`; abrir o MR para `refactor/app-center-v3` (D7) com a saída dos gates. O push e o MR pedem a confirmação do developer.
