# SP2 · OAuth e contas de serviço — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** os ecrãs de clientes OAuth e de contas de serviço (T12–T17, M12–M17) seguem os boards e os templates do DS v3. Um cliente de máquina regista-se sem erro, o erro 400 aponta o campo, e o segredo novo nunca se perde por uma ligação interna.

**Architecture:** uma tarefa por ecrã ou por regra transversal. Primeiro as correções críticas de dados (scopes, erros por campo), depois a migração para os templates do DS: `IGRPFormPage`, `IGRPDetailPage` + `IGRPEntityHeader` e `IGRPWizard`. Os textos ficam para uma tarefa só de catálogo. As ações (`src/actions/oauth-clients.ts`, `service-accounts.ts`) mantêm a forma, exceto o novo campo `fieldErrors` na falha. Os testes seguem a costura que já existe: Testing Library em `src/__tests__/{oauth-clients,service-accounts,accounts,actions}/`.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, react-hook-form + Zod v4, next-intl 4, TanStack Query 5, Vitest 5 + Testing Library, `@igrp/igrp-framework-react-design-system` `0.3.0-next.1`, `@igrp/framework-next-ui` `0.3.0-next.4`.

**Spec:** [requirements.md](../requirements.md) §7 «SP2»; linhas T12–T17 e M12–M17 em [plan.md](../plan.md) §1; critérios em [validation.md](../validation.md) «SP2 a SP6»; achados T12#1–T17#2, M12–M17 e os sistémicos S1, S4 e S5 em `design/briefing/problemas.md` (raiz do workspace, linhas 1505–1590); boards T12–T17 e M12–M17 do canvas «Application Center v3».

**Ramo:** `refactor/app-center-v3-sp2-fluxos`, cortado de `refactor/app-center-v3` (D7). O ramo `refactor/app-center-v3-sp2` já existe e já foi integrado: tinha as correções do brief de auditoria (upload, permissões, Redis, I4).

## Global Constraints

- Pacotes: `@igrp/*` em `0.3.0-next.*` (tag `next`); `@tanstack/react-table` `9.3.1`; Next.js `16.4.6`; React `19.3.1`; Node `>=24.22.2`; `pnpm` `12.15.0`. O DS fica em `0.3.0-next.1` até ao fim do SP2.
- UI só de `@igrp/igrp-framework-react-design-system`: Horizon (`IGRP*`) primeiro, primitiva só se não houver Horizon. Tokens só de `/tokens`. Nunca `npx shadcn add`.
- Sem wrapper nem cópia local de um componente do DS (R29). Um contorno temporário leva `// shortcut: <limite>, <quando mudar>`.
- Regras de design: `.interface-design/system.md` R01–R48; voz PT-PT (R32): sentence case, «Guardar», nunca «Salvar», sem «Você».
- Texto do utilizador em `src/i18n/messages/pt.json`, no namespace da feature. `en.json` e `fr.json` têm exatamente as mesmas chaves. As mensagens com plural incluem `=0`. Uma chave que fica sem leitor sai dos 3 catálogos na mesma tarefa.
- Tipos de tabela importados do DS, nunca de `@tanstack/react-table`.
- Foco: `focus-visible:focus-ring`; texto de ligação: `text-link`; o `check:ui` bloqueia `ring-ring`, `text-primary` em texto, `space-x/y-*` e cores literais.
- Formatação: Biome. `pnpm lint` altera ficheiros e não deve tocar em `docs/`, `README.md` nem `CLAUDE.md`; o CI corre `biome ci .`.
- O modo de pré-visualização (`IGRP_PREVIEW_MODE=true`, `AUTH_PROVIDER=none`) funciona em todos os ecrãs alterados.
- Quando o board contraria o DS, manda o DS, e a diferença fica na mensagem do commit.
- O segredo de um cliente (`clientSecret`) nunca entra na cache do TanStack Query, num URL, num log nem no `sessionStorage`.
- `pnpm test` fica 100 % verde no fim de cada tarefa.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Comandos

- Um ficheiro de teste: `pnpm vitest run <caminho>`.
- Gates: `pnpm typecheck`, `pnpm check:ui`, `pnpm lint:i18n`, `pnpm exec biome ci .`, `pnpm test`. A suite completa demora cerca de 5 minutos: corre-a no fim de cada tarefa, não a cada passo.

## Decisões deste plano

- **Já feito, fora do SP2:**
  - M12#1 e S7/S20: as confirmações já são `IGRPAlertDialog`, e a desativação usa `Lock` com `variant="primary"`.
  - T12#3: os separadores já são `IGRPTabs as="nav"` (SP1, I4).
  - Permissões nas ações: commit `b2dfb74`.
- **Lista de contas fica no layout partilhado.** `IGRPListPage` exige um `header` próprio. Aqui o cabeçalho e os separadores vivem em `settings/accounts/layout.tsx`, partilhados pelos 2 separadores. Por isso as listas não usam `IGRPListPage`: o layout mantém `IGRPPageHeader` + `AccountsTabs`, e cada lista mantém toolbar, tabela e estados. A diferença fica registada no commit. Custo se estiver errado: mover o cabeçalho para cada página mais tarde.
- **Scopes obrigatórios, sem valor inventado (T13#1, T16#1).** O backend exige pelo menos 1 scope (`@NotEmpty scopes`), mas não define um scope de máquina. O schema exige pelo menos 1 scope. Em `client_credentials`, o campo fica vazio e a ajuda diz o que escrever; não se pré-preenche um valor que o backend não define. Os scopes web por omissão (`openid`, `email`, `profile`) ficam como estão. O valor escrito no campo continua a ser decisão do administrador.
- **Erros por campo (T13#2).** O backend devolve `400` com `problemDetail.errors: Record<campoDoPedido, mensagem>`. Os campos do pedido têm o mesmo nome dos campos do formulário, exceto `applicationId`, que no formulário é `applicationCode`. O toast fica só com o título do erro.
- **Proteção do segredo (M15#1).** `useIGRPLeaveGuard` do DS já interceta ligações internas, Voltar e `beforeunload`. Substitui os 3 `beforeunload` feitos à mão (`oauth-client-create.tsx`, `oauth-client-detail.tsx`, `service-account-wizard.tsx`). Enquanto o segredo está no ecrã e não foi confirmado, o guard fica ligado com a descrição do segredo. O diálogo de rodar o segredo é modal e já bloqueia o resto da página, por isso não muda.
- **«Quem usa a conta» fica fora do ecrã (D6, M17).** A API não diz que sistemas usam uma conta de serviço ([plan.md](../plan.md) §4). Eliminar uma conta em uso continua a avisar pelo cliente OAuth ligado; o resto entra como pedido à API.
- **Breadcrumb (S1, só nestes ecrãs).** Cada página declara o trilho com `IGRPPageBreadcrumbs` de `@igrp/framework-next-ui`: «Definições › Contas e serviços › Clientes OAuth › {nome do cliente}». O nome vem da página, nunca do URL. O `breadcrumbRouteLabels` global fica para o SP6.

## Review Focus

1. Um cliente só com `client_credentials` e sem scopes não é enviado: aparece o erro no campo Scopes. (Task 1, teste `requires at least one scope for a machine client`.)
2. Um `400` com `errors.redirectUris` mostra a mensagem por baixo das URIs, não só num toast. (Task 2, teste `puts each API field error on its field`.)
3. Depois de registar, um clique no logótipo ou no breadcrumb pergunta antes de sair, e o segredo continua no ecrã se o administrador escolher ficar. (Task 3, teste `asks before an in-app link leaves the new secret`.)
4. Sem clientes disponíveis, o wizard começa em «Registar um novo cliente». Se o pedido falhar, mostra o erro com «Tentar novamente» e não diz «não há clientes». (Task 6, testes `starts on a new client when none is available` e `shows the load error instead of "no clients"`.)
5. Rodar o segredo mostra o novo segredo antes de o diálogo poder fechar; Escape e clique fora perguntam antes de fechar. (Task 8, teste `shows the new secret before the rotate dialog can close`.)
6. Desativar ou eliminar um cliente ligado a uma conta de serviço nomeia a conta no diálogo. (Task 8, teste `names the linked service account`.)
7. O segredo nunca entra na `QueryCache` depois de registar, rodar ou criar pelo wizard. (Tasks 3 e 6, teste `keeps the secret out of the query cache`.)

---

### Task 1: Scopes obrigatórios (T13#1, T16#1)

**Files:**
- Modify: `src/features/oauth-clients/oauth-client-schemas.ts` (`makeOAuthClientSchemas`, campo `scopes`)
- Modify: `src/features/oauth-clients/components/oauth-client-form-sections.tsx` (`syncScopeDefaults`, rótulo Scopes)
- Modify: `src/features/service-accounts/service-account-schemas.ts` (`machineClientFormValues`)
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/oauth-clients/oauth-client-schemas.test.ts`, `src/__tests__/oauth-clients/components/oauth-client-create.test.tsx`

**Interfaces:**
- Produces: `oauthClients.validation.scopesRequired` = «Indique pelo menos um scope.»; `oauthClients.form.scopesHelpMachine` = «Um cliente de máquina precisa de pelo menos um scope, por exemplo o nome da API a que acede.»

- [ ] **Step 1: Write the failing tests**

```ts
it("requires at least one scope for a machine client", () => {
  const { create } = makeOAuthClientSchemas(t);
  const r = create.safeParse({ ...machineClientFormValues(), clientId: "svc", clientName: "Svc" });
  expect(r.success).toBe(false);
  expect(r.error?.issues.find((i) => i.path[0] === "scopes")?.message).toBe("oauthClients.validation.scopesRequired");
});
it("keeps the web defaults when authorization_code is chosen", () => {
  expect(emptyOAuthClientFormValues().scopes).toEqual(["openid", "email", "profile"]);
});
```

In `oauth-client-create.test.tsx`, add `does not send a machine client without scopes`: untick `authorization_code`, tick `client_credentials`, submit. Expect `createOAuthClient` not called, and the text «Indique pelo menos um scope.» visible.

- [ ] **Step 2: Run them and see them fail.** Run: `pnpm vitest run src/__tests__/oauth-clients`. Expected: the 2 new tests fail.
- [ ] **Step 3: Implement.**
  - `scopes: z.array(z.string().trim().min(1)).min(1, t("validation.scopesRequired"))`.
  - `syncScopeDefaults` empties the web defaults when only `client_credentials` is left, as it does today. It still re-adds them when `authorization_code` comes back.
  - The Scopes field shows `required` and, when `grantTypes` is only `client_credentials`, the `scopesHelpMachine` help.
  - `machineClientFormValues()` keeps `scopes: []`: the admin types one.
- [ ] **Step 4: Run the tests and see them pass.** Run: `pnpm vitest run src/__tests__/oauth-clients src/__tests__/service-accounts`. Expected: PASS.
- [ ] **Step 5: Commit.** `fix(oauth-clients): a client needs at least one scope (T13#1, T16#1)`

### Task 2: Erros da API por campo (T13#2)

**Files:**
- Modify: `src/lib/utilities.ts` (`ApiErrorLike`, `toActionError`)
- Create: `src/lib/form-errors.ts`
- Modify: `src/actions/types.ts` (`ActionResult`)
- Modify: `src/actions/oauth-clients.ts` (`failure`)
- Modify: `src/features/oauth-clients/components/oauth-client-create.tsx`, `oauth-client-detail.tsx`, `src/features/service-accounts/components/wizard/service-account-wizard.tsx` (`submitNew`)
- Test: `src/__tests__/lib/utilities.test.ts`, `src/__tests__/lib/form-errors.test.ts`, `src/__tests__/oauth-clients/components/oauth-client-create.test.tsx`

**Interfaces:**
- Produces:
  - `export function extractFieldErrors(error: unknown): Record<string, string> | undefined`, in `utilities.ts`. It reads `problemDetail.errors`, and also `JSON.parse(details).errors` for the old shape.
  - `toActionError(error)` returns `{ error: string; status?: number; fieldErrors?: Record<string, string> }`.
  - `ActionResult<T>` failure gains `fieldErrors?: Record<string, string>`.
  - `export function applyFieldErrors<T extends FieldValues>(form: UseFormReturn<T>, fieldErrors: Record<string, string> | undefined, rename?: Record<string, Path<T>>): boolean`, in `form-errors.ts`. It calls `form.setError` for each known field, focuses the first one and returns `true` when it set at least one. Fields that are not in the form are ignored.

- [ ] **Step 1: Write the failing tests.**
  - `utilities.test.ts`: `reads field errors from problemDetail.errors`. With `{ status: 400, problemDetail: { errors: { scopes: "must not be empty" } } }`, expect `extractFieldErrors` to equal `{ scopes: "must not be empty" }`, and `toActionError(...).fieldErrors` to be the same.
  - `form-errors.test.ts`: `renames applicationId and ignores unknown fields`. Expect `applyFieldErrors(form, { applicationId: "x", nope: "y" }, { applicationId: "applicationCode" })` to return `true`, `form.getFieldState("applicationCode").error?.message` to be `"x"`, and no error for `nope`.
  - `oauth-client-create.test.tsx`: `puts each API field error on its field`. `createOAuthClient` resolves `{ success: false, status: 400, error: "Erros de validação", fieldErrors: { redirectUris: "URI inválido" } }`. Expect «URI inválido» inside the redirect URIs field, and the toast title «Erros de validação».
- [ ] **Step 2: Run them and see them fail.** Run: `pnpm vitest run src/__tests__/lib src/__tests__/oauth-clients/components/oauth-client-create.test.tsx`.
- [ ] **Step 3: Implement** the interfaces above. `failure()` in `oauth-clients.ts` spreads `toActionError`. The create, edit and wizard forms call `applyFieldErrors` before the toast. The existing 409 → `clientId` branch stays.
- [ ] **Step 4: Run the tests and see them pass.**
- [ ] **Step 5: Commit.** `fix(oauth-clients): API validation errors land on their fields (T13#2)`

### Task 3: Registar cliente com `IGRPFormPage` e segredo protegido (T13, M15)

**Files:**
- Modify: `src/features/oauth-clients/components/oauth-client-create.tsx`
- Modify: `src/i18n/messages/{pt,en,fr}.json` (`oauthClients.create.*`, `common.sensitiveValue.hint`)
- Test: `src/__tests__/oauth-clients/components/oauth-client-create.test.tsx`

**Interfaces:**
- Consumes: Task 2 `applyFieldErrors`.
- Produces: `oauthClients.create.secretLeave` = «O segredo não volta a ser mostrado. Se não o guardou, terá de gerar outro.» It is the `description` of the leave guard while the secret is shown.

- [ ] **Step 1: Write the failing tests.**
  - `asks before an in-app link leaves the new secret`. Register, with the mock returning `clientSecret: "s3cret"`, and render an `<a href="/settings">` beside the page. Click it. Expect the dialog «Sair sem guardar?» with `secretLeave`, and the router not called. Choose «Continuar a editar»: the secret is still in the field.
  - `moves focus to the result title after registering`. Expect the heading «Cliente registado» to have focus.
  - `keeps the secret out of the query cache`. After registering, no entry of `queryClient.getQueryCache().getAll()` holds `"s3cret"` (`JSON.stringify` of the state data).
  - `names the page «Registar cliente OAuth»`.
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement.**
  1. The form uses `IGRPFormPage`, with:
     - `title` = `create.title`;
     - `back` = `{ href: ROUTES.OAUTH_CLIENTS, label }`;
     - `formId`, `dirty`, `pending`;
     - `submitLabel` «Registar cliente»;
     - `onCancel` → `router.push`.
     The local leave dialog and the `beforeunload` go: `IGRPFormPage` guards while the form is dirty.
  2. The result (`CreatedResult`):
     - The heading has `tabIndex={-1}` and is focused on mount.
     - `useIGRPLeaveGuard(!!secret && !confirmed, { description: t("create.secretLeave") })`, with its `dialog` rendered once.
  3. Catalog:
     - `create.title` «Registar cliente OAuth» (T13#4).
     - `create.doneWithoutSecret` «O cliente {clientId} foi registado, mas o servidor não devolveu o segredo. Gere um novo segredo nos detalhes do cliente antes de o usar.» (T13#3).
     - `common.sensitiveValue.hint` «O valor fica oculto para não aparecer em partilhas de ecrã. O botão Copiar copia sempre o valor completo.» (T13#5).
     - `create.finish` «Ver cliente» (T17#1).
- [ ] **Step 4: Run the tests and see them pass.** Run: `pnpm vitest run src/__tests__/oauth-clients`.
- [ ] **Step 5: Commit.** `feat(oauth-clients): register page on IGRPFormPage; the new secret survives in-app links (T13, M15)`

### Task 4: Detalhe do cliente com `IGRPDetailPage` (T14, T12#2)

**Files:**
- Modify: `src/features/oauth-clients/components/oauth-client-detail.tsx`
- Modify: `src/features/oauth-clients/components/oauth-client-form-sections.tsx` (Client ID field and secret pseudo-field in `mode="edit"`)
- Modify: `src/features/accounts/components/account-cells.tsx:51` (`size="icon-sm"`)
- Modify: `src/app/(igrp)/(home)/settings/accounts/clients/[id]/page.tsx` (`IGRPPageBreadcrumbs`)
- Test: `src/__tests__/oauth-clients/components/oauth-client-detail.test.tsx`, `src/__tests__/oauth-clients/components/oauth-client-columns.test.tsx`

**Interfaces:**
- Produces: `oauthClients.detail.secretTerm` = «Client secret»; `oauthClients.detail.secretDescription` = «Mostrado apenas uma vez, ao registar ou ao gerar um novo segredo.»

- [ ] **Step 1: Write the failing tests.**
  - `shows the client ID once, in the header, with a copy button`. Expect `getAllByText("svc-reports")` to have length 1, and `getByRole("button", { name: /Copiar Client ID/ })`.
  - `describes the secret as text, not as a field`. Expect `getByRole("term")` to have the text «Client secret», and `queryByRole("textbox", { name: "Client secret" })` to be null.
  - `has one h1 and one way back`. Expect `getAllByRole("heading", { level: 1 })` to have length 1, and `getAllByRole("link", { name: /Voltar|Clientes OAuth/ })` to have length 1.
  - In `oauth-client-columns.test.tsx`: `copy button is 32 px (icon-sm)`. Expect the copy button to have `data-size="icon-sm"`.
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement.**
  1. `IGRPDetailPage`, with:
     - `back` = `{ href: ROUTES.OAUTH_CLIENTS, label: t("detail.back") }`;
     - `entity` = `IGRPEntityHeader` props: `title` the name, `status` the `IGRPStatusBadge`, `identifier` `{ label: "Client ID", value, copyable: true }`, `actions` = the current header actions;
     - `status` from the query (`loading` / `not-found` on a 404 / `error` / `ready`).
  2. The local `BackButton` and the header made by hand go.
  3. In `mode="edit"`, `OAuthClientFormSections` does not render the Client ID field. `clientIdHelpEdit` leaves the 3 catalogs.
  4. The secret pseudo-field becomes a `<dl>` with `secretTerm` and `secretDescription`.
  5. The `beforeunload` goes. Edit mode uses `useIGRPLeaveGuard(form.formState.isDirty)`.
  6. The page renders `<IGRPPageBreadcrumbs items={[{ label: "Definições", href: "/settings" }, { label: "Contas e serviços", href: ROUTES.OAUTH_CLIENTS }, { label: name }]} />`, with the labels from the catalog.
- [ ] **Step 4: Run the tests and see them pass.**
- [ ] **Step 5: Commit.** `feat(oauth-clients): client detail on IGRPDetailPage (T14, T12#2)`

### Task 5: Detalhe da conta de serviço com `IGRPDetailPage` (T17)

**Files:**
- Modify: `src/features/service-accounts/components/service-account-detail.tsx`, `service-account-client-card.tsx`, `effective-permissions-card.tsx`
- Modify: `src/app/(igrp)/(home)/settings/accounts/services/[id]/page.tsx`
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/service-accounts/components/service-account-detail.test.tsx`

- [ ] **Step 1: Write the failing tests.**
  - `labels the metrics in full`. Expect «Permissões via perfis», «Permissões diretas» and «Total (sem repetidos)».
  - `says «Sem aplicação» when the account has none`.
  - `names the link to the client`. Expect `getByRole("link", { name: "Abrir cliente" })`.
  - `has one h1 and one way back`.
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement** `IGRPDetailPage` the same way as Task 4: `identifier` is the client ID of the linked client, `copyable`. Then change the catalog keys used by these cards:
  - the 3 metric labels;
  - `clientCard.open` «Abrir cliente»;
  - the «sem aplicação» label, replacing the em dash after «Aplicação».
- [ ] **Step 4: Run the tests and see them pass.**
- [ ] **Step 5: Commit.** `feat(service-accounts): account detail on IGRPDetailPage (T17)`

### Task 6: Wizard com `IGRPWizard` (T16)

**Files:**
- Modify: `src/features/service-accounts/components/wizard/service-account-wizard.tsx`, `wizard-client-step.tsx`, `wizard-result.tsx`
- Keep: `src/features/service-accounts/lib/wizard-state.ts` (the reducer stays; `IGRPWizard` is controlled by `current` / `onStepChange`)
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/service-accounts/components/service-account-wizard.test.tsx`, `service-account-wizard-new-client.test.tsx`, `wizard-result.test.tsx`

**Interfaces:**
- Consumes: Task 1 (scopes), Task 2 (`applyFieldErrors` in `submitNew`).
- Produces: `serviceAccounts.clientStep.loadError` = «Não foi possível carregar os clientes OAuth.»; `serviceAccounts.clientStep.noneReason` = «Não há clientes do tipo máquina sem conta de serviço. Registe um novo.»

- [ ] **Step 1: Write the failing tests.**
  - `starts on a new client when none is available`. With `listOAuthClients` resolving `[]`, expect the radio «Registar um novo cliente OAuth» to be checked.
  - `shows the load error instead of "no clients"`. With a rejection, expect `getByRole("alert")` to contain `loadError` plus the button «Tentar novamente», and `noneReason` to be absent. Clicking «Tentar novamente» calls the list again.
  - `names the client radio group`. Expect `getByRole("radiogroup", { name: "Cliente OAuth" })`.
  - `moves focus to the new step title`. After «Continuar», expect the step heading to have focus.
  - `asks before an in-app link leaves the new secret`, the same as Task 3, on the result step.
  - `keeps the secret out of the query cache`, the same as Task 3.
  - In `wizard-result.test.tsx`, update the button names: «Ver conta de serviço» (T17#1).
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement.**
  1. Replace the rail and the footer with `IGRPWizard`, with:
     - `steps` from `wizard-state`;
     - `current` = `state.step`;
     - `onStepChange`, which dispatches only to completed steps, as the rail does today;
     - `footer.next`: label, `pending` and `disabled`;
     - `footer.back` and `footer.cancel` → the leave guard.
     `IGRPWizard` moves focus to the step title.
  2. The initial `clientMode` is `"new"` when `available.data?.length === 0`.
  3. `available.isError` → `IGRPInlineError` with `loadError` and `onRetry={available.refetch}`.
  4. The `h3` «Cliente OAuth» gets an `id`, and the `RadioGroup` gets `aria-labelledby`.
  5. When «Continuar» is disabled because no client is picked, `aria-describedby` points to `noneReason`.
  6. The `beforeunload` goes. While dirty use `useIGRPLeaveGuard(dirty)`; on the result use `useIGRPLeaveGuard(!!secret && !confirmed, { description })`.
  7. The client combobox gets `aria-label` = «Cliente OAuth» (S5).
- [ ] **Step 4: Run the tests and see them pass.** Run: `pnpm vitest run src/__tests__/service-accounts`.
- [ ] **Step 5: Commit.** `feat(service-accounts): wizard on IGRPWizard; no dead end without clients (T16)`

### Task 7: Listas e cabeçalho das contas (T12#1, T15#1, S4, S5, S1)

**Files:**
- Modify: `src/app/(igrp)/(home)/settings/accounts/layout.tsx`
- Create: `src/features/accounts/components/accounts-header-action.tsx`
- Modify: `src/features/oauth-clients/components/oauth-client-toolbar.tsx`, `src/features/service-accounts/components/service-account-toolbar.tsx`
- Modify: `src/features/service-accounts/lib/service-account-utils.ts` (`formatAccessSummary`)
- Modify: `src/features/oauth-clients/components/oauth-client-columns.tsx`, `src/features/service-accounts/components/service-account-columns.tsx`
- Modify: the list pages `clients/page.tsx` and `services/page.tsx` (`IGRPPageBreadcrumbs`)
- Test: `src/__tests__/accounts/accounts-header-action.test.tsx`, `src/__tests__/oauth-clients/components/oauth-client-list.test.tsx`, `src/__tests__/service-accounts/components/service-account-list.test.tsx`, `src/__tests__/service-accounts/lib/service-account-utils.test.ts`

**Interfaces:**
- Produces: `export function AccountsHeaderAction(): React.JSX.Element | null`, a client component that reads `usePathname()`. On `ROUTES.OAUTH_CLIENTS` it renders an `IGRPButton` link «Registar cliente» to `${ROUTES.OAUTH_CLIENTS}/new`; on `ROUTES.SERVICE_ACCOUNTS`, «Nova conta de serviço». It renders it only when `igrpAuthorize`-backed `canCreate` is true (prop from the server layout: `igrpAuthorize(CLIENT_CREATE_PERMISSION)`), and nothing on detail or new routes.

- [ ] **Step 1: Write the failing tests.**
  - `puts the create action in the header, per tab`: on the clients route the link «Registar cliente», on the services route «Nova conta de serviço», on `/clients/abc` none.
  - The lists: `has no create button in the toolbar`.
  - `names the filter comboboxes`. Each toolbar `IGRPCombobox` has an accessible name equal to its placeholder: «Tipo», «Estado», «Aplicação».
  - `formatAccessSummary`:
    - `(0, 1)` → «1 permissão direta»;
    - `(2, 0)` → «2 perfis»;
    - `(0, 0)` → «Sem acesso»;
    - `(1, 3)` → «1 perfil · 3 permissões diretas».
  - `keeps the status column below md`. The status column `meta` has no `hideBelow` (or the DS equivalent). If the DS hides it anyway, write the limit in the report and add a `shortcut:`.
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement** the interface above, then:
  - Remove the toolbar buttons. The empty states keep their own action.
  - Pass `aria-label` to each filter combobox.
  - Use the new `serviceAccounts.accessSummary` with `=0` cases and the full nouns.
  - Add the breadcrumbs: «Definições › Contas e serviços › Clientes OAuth» and «… › Contas de serviço».
- [ ] **Step 4: Run the tests and see them pass.**
- [ ] **Step 5: Commit.** `feat(accounts): create action in the header, named filters, PT breadcrumbs (T12#1, T15#1, S1, S5)`

### Task 8: Textos dos diálogos e das ajudas (M12#2, M14, M17#1, T15#2, T16#5)

**Files:**
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Modify: `src/features/oauth-clients/components/oauth-client-activation-dialog.tsx`, `oauth-client-rotate-secret-dialog.tsx`, `src/features/service-accounts/components/service-account-activation-dialog.tsx`, `service-account-delete-dialog.tsx`
- Test: the dialog tests in `src/__tests__/oauth-clients/components/` and `src/__tests__/service-accounts/components/service-account-dialogs.test.tsx`

PT text, exactly:

| Chave | Texto |
|---|---|
| `oauthClients.activation.titleDeactivate` | «Desativar {name}?» |
| `oauthClients.activation.confirmDeactivate` | «Desativar cliente» |
| `serviceAccounts.activation.titleDeactivate` | «Desativar {name}?» |
| `serviceAccounts.activation.confirmDeactivate` | «Desativar conta» |
| `oauthClients.rotate.closeTitle` | «Fechar sem guardar o segredo?» |
| `oauthClients.rotate.closeDescription` | «O novo segredo não volta a ser mostrado. Se não o guardou, terá de gerar outro.» |
| `oauthClients.rotate.closeBack` | «Voltar ao segredo» |
| `oauthClients.rotate.closeConfirm` | «Fechar mesmo assim» |
| `oauthClients.rotate.consequences` | lista de 3 itens: «O segredo atual deixa de funcionar de imediato.» · «Os tokens já emitidos continuam válidos até expirarem.» · «O ID do cliente não muda.» |
| `oauthClients.rotate.consequenceLinked` | «Também deixa de funcionar para a conta de serviço {name}.» (item extra quando há conta) |
| `serviceAccounts.delete.alsoClientHint` | «Se não marcar, o cliente OAuth fica ativo e continua a poder autenticar sem a conta.» |
| `serviceAccounts.list.emptyDescription` | «Uma conta de serviço dá perfis e permissões a um sistema que acede às APIs sem utilizador. Usa um cliente OAuth do tipo máquina.» |
| `serviceAccounts.meta.listDescription` | «Sistemas que acedem às APIs sem utilizador.» |
| `serviceAccounts.clientStep.description` | «A conta autentica com este cliente. Só aparecem clientes do tipo máquina que ainda não têm conta de serviço.» |

- [ ] **Step 1: Write the failing tests.**
  - `names the client in the deactivate title and button`: expect the heading «Desativar svc-reports?» and the button «Desativar cliente». Do the same for the account, with «Desativar conta».
  - `lists the consequences of a new secret`: expect `getAllByRole("listitem")` to have length 3, or 4 with a linked account.
  - `asks to close without saving the secret`: expect «Fechar sem guardar o segredo?» and the 2 buttons.
  - `shows the new secret before the rotate dialog can close`: after «Gerar novo segredo», expect the field «Client secret» with the new value; Escape opens «Fechar sem guardar o segredo?» and the secret is still there after «Voltar ao segredo».
  - `names the linked service account`: for a client with `serviceAccountName: "Relatórios"`, the deactivate and delete dialogs contain «Relatórios».
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement.**
  - Write the PT catalog keys from the table.
  - `en` and `fr` get the same keys, translated with the same meaning.
  - The rotate description renders a `<ul>`.
  - Remove the keys that lose their reader: `rotate.description`, `rotate.descriptionLinked`, and the old `close*` keys if they are renamed.
- [ ] **Step 4: Run the tests and see them pass.** Then run `pnpm lint:i18n` and the test `en and fr carry exactly the pt keys`.
- [ ] **Step 5: Commit.** `fix(accounts): dialog and help copy from the boards (M12#2, M14, M17#1, T15#2, T16#5)`

### Task 9: Fecho

- [ ] **Step 1: Run every gate:** `pnpm typecheck`, `pnpm check:ui`, `pnpm lint:i18n`, `pnpm exec biome ci .`, `pnpm test`. Expected: all pass.
- [ ] **Step 2: Check in preview mode** (`IGRP_PREVIEW_MODE=true`) at 1440 px and 375 px: the lists, register, client detail, wizard and account detail. Expect no horizontal scroll at 375 px and the status visible.
- [ ] **Step 3: Tick in `validation.md`** «SP2 a SP6 · Por board» for T12–T17 and M12–M17. Each «Review Focus» line above has its test.
- [ ] **Step 4: Commit** `docs(sp2): validation`. Open the MR to `refactor/app-center-v3` only on request (D7). The marks in `design/briefing/cobertura.md` go in their own commit on the root `master`, also only on request.
