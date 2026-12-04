# SP1 · Componentes partilhados (restantes) — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a app deixa de ter componentes locais onde o DS v3 tem um: toasts com `id` fixo e sem `sonner` direto, estado com `IGRPStatusBadge`, vazios com `IGRPEmptyState`, as 13 pesquisas feitas à mão no DS, menus ⋯ com `IGRPRowActions`, separadores entre rotas com `IGRPTabs as="nav"`, os boards M29–M32 e Toasts no código, e o código e as chaves mortas apagados.

**Architecture:** troca componente a componente, sem mudar dados nem ações. Cada tarefa troca um tipo de componente em todos os locais, apaga o componente local e as chaves i18n que ficam sem uso, e acrescenta uma regra ao `scripts/check-ui-rules.mjs` quando o padrão antigo pode voltar. Os testes seguem a costura que já existe (Testing Library em `src/__tests__/<domínio>/`).

**Tech Stack:** Next.js 16.4.6, React 19.3.1, react-hook-form + Zod v4, next-intl 4, Vitest 5 + Testing Library, `@igrp/igrp-framework-react-design-system` `0.3.0-next.0` (versão exata, fixada para este subprojeto).

**Spec:** [requirements.md](../requirements.md) §7 «SP1»; lista de componentes em [plan.md](../plan.md) §1 (linhas M29–M32 e Toasts) e §2; critérios em [validation.md](../validation.md) «SP1»; achados S18, S19, M29#1–M32#2 e TOASTS#1–#7 em `design/briefing/problemas.md` (raiz do workspace); boards «M29 · M30 · M31 · M32 Filtros e seletores» e «Toasts» do canvas «Application Center v3»; regras R14, R23 e R32 em `.interface-design/system.md`.

**Ramo:** `refactor/app-center-v3-sp1`, cortado de `refactor/app-center-v3` (D7).

## Global Constraints

- Pacotes: `@igrp/*` em `0.3.0-next.*` (tag `next`); `@tanstack/react-table` `9.3.1`; Next.js `16.4.6`; React `19.3.1`; Node `>=24.22.2`; `pnpm` `12.15.0`. O DS fica em `0.3.0-next.0` até ao fim do SP1.
- UI só de `@igrp/igrp-framework-react-design-system`: Horizon (`IGRP*`) primeiro, primitiva só se não houver Horizon. Tokens só de `/tokens`. Nunca `npx shadcn add`. Tudo se importa da raiz do pacote.
- Sem wrapper nem cópia local de um componente do DS para contornar uma prop em falta (R29). O contorno temporário leva `// shortcut: <limite>, <quando mudar>`.
- Regras de design: `.interface-design/system.md` R01–R48; voz PT-PT (R32): sentence case, «Guardar», nunca «Salvar», sem «Você».
- Texto do utilizador em `src/i18n/messages/pt.json`, no namespace da feature; `en.json` e `fr.json` com exatamente as mesmas chaves (o teste `en and fr carry exactly the pt keys` verifica); mensagens com plural incluem `=0`. Uma chave que fica sem leitor sai dos três catálogos na mesma tarefa.
- Tipos de tabela importados do DS (`ColumnDef`, `Column`, `RowSelectionState`), nunca de `@tanstack/react-table`, exceto nos diálogos de seleção que usam `useTable` diretamente.
- Foco: `focus-visible:focus-ring`; texto de ligação: `text-link`; nunca `ring-ring`, `text-primary` em texto, `space-x/y-*`, cores literais (o `check:ui` bloqueia).
- Formatação: Biome (`pnpm lint` altera ficheiros; não deve tocar em `docs/`, `README.md` nem `CLAUDE.md` — reverter com `git checkout -- docs README.md CLAUDE.md` se tocar).
- O modo de pré-visualização (`IGRP_PREVIEW_MODE=true`, `AUTH_PROVIDER=none`) tem de funcionar em todo o ecrã alterado.
- Quando o board contraria o DS, manda o DS; a diferença fica registada na mensagem do commit.
- Nenhum subprojeto depois de SP-Marca fecha com testes vermelhos: `pnpm test` 100 % verde no fim de cada tarefa.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Comandos

- Um ficheiro de teste: `pnpm vitest run <caminho>`.
- Gates: `pnpm typecheck`, `pnpm check:ui`, `pnpm lint:i18n`, `pnpm test` (a suite completa demora cerca de 10 minutos; corra-a no fim de cada tarefa, não a cada passo).
- Regras do `check:ui`: `scripts/check-ui-rules.mjs` (lista `RULES`), testadas em `scripts/check-ui-rules.test.ts`.

## Decisões deste plano

- **Fora do SP1** (o `plan.md` §2 marca-os para outro subprojeto): `selectable-data-table` e `use-membership-editor` (SP3, SP5), `sensitive-value-disclosure` (SP2), `multi-select-field` (SP4, M21), `back-button` (SP6, T07), `report-pager` e `sortable-header` (SP6, T18). O `CommandInput` de departamento do `user-role-dialog` fica para o M22 (SP5). Os separadores por `?tab=` de `dept-detail` e `user-profile-tabs` já usam `IGRPTabs` e ficam para SP3 e SP6.
- **Já não existem**: `components/home-overview`, `copy-button`, `(igrp)/_page.tsx` e o namespace `home.*` (apagados em `0196599` e `2f331f7`). Nada a fazer.
- **TOASTS#1 só com `id`.** A parte «o erro fica também junto do formulário» (`IGRPInlineError` no diálogo) entra com o board de cada formulário (SP2–SP6). O SP1 dá a cada ação que pode falhar um `id` fixo, partilhado pelo toast de sucesso e pelo de erro da mesma ação, para um novo erro atualizar o toast em vez de empilhar e para o sucesso de uma nova tentativa substituir o erro.
- **Formato do `id`**: `"<domínio>.<ação>"` em kebab-case, um literal no ficheiro da ação, por exemplo `"departments.create"`, `"departments.delete"`, `"roles.permissions-save"`. Uma ação por entidade que pode correr em várias linhas ao mesmo tempo acrescenta o código: `` `users.status-${user.id}` ``.
- **Erro não fecha sozinho.** O `useIGRPToast` já deixa os erros fixos (`duration` infinita) quando não se passa `duration`. A regra é: nenhum toast `type: "error"` passa `duration`.
- **Pesquisa.** Lista ou cabeçalho de diálogo sem rótulo visível: `IGRPListToolbarSearch` (`value`, `onValueChange`, `placeholder`; o `placeholder` é também o nome acessível). Onde a pesquisa precisa de ficar desativada (`user-applications` a carregar, `user-role-dialog` sem departamento) ou de foco por atalho (`app-catalog`): `IGRPInputSearch` com `aria-label`, `submit={false}` e `setValueChange` (o `onSearch` só dispara com Enter). Campo com rótulo visível (`scoped-picker-dialog`): `IGRPInputSearch` com `label`. A lógica de filtro de cada ecrã fica igual. As chaves `*.searchLabel` que deixam de ser lidas saem. O botão de limpar próprio de `role-permissions-dialog` e `user-role-dialog` sai: fica o limpar nativo de `type="search"`, com `// shortcut: sem botão de limpar nem Escape no DS (pedido D4 em plan.md §3), repor quando o IGRPListToolbarSearch/IGRPInputSearch os tiver.`
- **Estado.** `IGRPStatusBadge` com `label` vindo da app (os rótulos continuam nos catálogos da app). O tom vem de `status`: `ACTIVE` → `"active"`, `INACTIVE` → `"inactive"`, `DELETED` → `"deleted"`, `TEMPORARY` → `"pending"`, vazio ou desconhecido → `"inactive"` (é o que `statusClass` faz hoje). Convites: `REJECTED`/`CANCELED` → `"deleted"`, vazio → `"inactive"`, outro → `"pending"`. Auditoria: `SUCCESS` → `"success"`, `ACCESS_DENIED` → `"error"`, `UNUSUAL_IP` → `"warning"`, `PENDING` → `"pending"`, `ERROR` → `"error"`, desconhecido → `"inactive"` com o valor em bruto como `label`. `gender="f"` onde o rótulo é feminino (clientes OAuth com `feminine`).
- **Vazio (R14).** `kind="first-time"` quando a lista está vazia e o utilizador pode criar (há botão de criar); `kind="no-data"` quando está vazia sem ação de criar; `kind="no-results"` quando há dados mas a pesquisa ou o filtro não deixa nenhum. O título continua a ser a chave `*.emptyTitle` que existe; o botão passa para `action`. `level` fica no padrão (3), exceto onde o vazio é o único conteúdo de uma página com `h1`, onde também é 3.
- **Menu ⋯ (R23, M32).** `IGRPRowActions` com `itemLabel` = nome da linha, com o mesmo recurso de hoje quando o nome falta (`name || email`, `clientName || clientId`, `dept.name || dept.code`, `menu.name || menu.code`, `role.name || role.code`). Ligações usam `href`; destrutivas usam `tone: "destructive"` (o DS põe-nas no fim, depois de um separador — resolve M32#2). O item bloqueado dos clientes OAuth passa a `disabled` + `disabledReason`. Quando só sobra uma ação visível, o DS mostra um botão direto em vez do menu: é o comportamento do DS e aceita-se (linha do próprio utilizador na lista de utilizadores).
- **Rótulos do board M32**: utilizadores «Gerir», «Desativar utilizador» (e «Ativar utilizador»); menus «Editar menu», «Mover para cima», «Mover para baixo», «Eliminar menu». «Atribuir perfis» na linha do utilizador fica para SP5 (M22), porque abre o diálogo de atribuição que o SP5 reescreve.
- **Intervalo de datas (M30).** `IGRPDatePickerRange` com `confirm` (rodapé «Cancelar» / «Aplicar período» do DS), `numberOfMonths={2}` e `disabledDays={{ after: <hoje no fuso da plataforma> }}`. O seletor de período predefinido (24 h, 7 d, 30 d, personalizado) fica.
- **Ícone do menu (M31).** Primeiro `IGRPIconPicker`, se aceitar `value: string` e `onChange(value: string)` com nomes de ícones Lucide e o gatilho anunciar o ícone escolhido; senão `IGRPCombobox` com `showIcon` e as opções de `LUCIDE_ICON_OPTIONS`. O implementador regista no relatório qual usou e porquê.
- **Ligações com aspeto de botão.** `IGRPButtonLink` do DS, se aceitar `href` e um ícone; senão `IGRPButton asChild` com `next/link`. Os botões só de ícone levam `aria-label` (o DS mostra-o como tooltip). Perde-se o ícone de espera do `useLinkStatus`, que o DS não tem.
- **Não encontrado.** `AppCenterNotFound` → `IGRPEmptyState kind="no-results" level={2}` com o mesmo título.
- **Texto dos toasts (board Toasts).** Título com resultado e objeto: sucesso «{Objeto} {particípio}» («Departamento criado», «Aplicação criada», «Perfis atualizados»); erro «Não foi possível {verbo} {artigo} {objeto}» («Não foi possível eliminar o departamento»). A descrição não repete o título; a do erro é «Tente novamente.», salvo quando o erro da API dá um motivo. Os textos do board entram tal e qual (Task 2).

## Review Focus

1. Dois erros seguidos na mesma ação → um só toast, atualizado, e não dois empilhados. (Task 1, teste `reuses one toast id for every attempt of the same action`.)
2. Toast de erro → não fecha sozinho; nenhum erro passa `duration`. (Task 1, regra `no-error-toast-duration` do `check:ui` e o seu teste.)
3. Pesquisa ou filtro limpo → a lista volta a mostrar todos os itens. (Tasks 6 e 7, testes `shows every item again when the search is cleared`.)
4. Menu ⋯ só com teclado → Enter abre, setas percorrem, Enter escolhe, Escape fecha e devolve o foco ao gatilho; o gatilho diz «Ações para {nome}». (Task 8, teste `opens and runs a row action with the keyboard`.)
5. Linha sem nome (utilizador só com email, cliente sem nome) → o gatilho usa o recurso e nunca diz «Ações para » vazio. (Task 8, teste `names the trigger with the fallback when the row has no name`.)

---

### Task 1: Toasts com `id` fixo, sem `sonner` direto (TOASTS#1, TOASTS#3)

**Files:**
- Modify: `src/features/users/components/invite/accept-invite-page.tsx` (10 chamadas a `toast` do `sonner`)
- Modify: `src/app/(invite)/layout.tsx` (`<Toaster richColors position="top-right" />` → `<IGRPToaster />`)
- Modify: todos os ficheiros com `igrpToast(` (113 chamadas em 43 ficheiros; `grep -rn "igrpToast(" src --include=*.tsx --include=*.ts`)
- Modify: `scripts/check-ui-rules.mjs`, `scripts/check-ui-rules.test.ts`
- Test: `src/__tests__/departments/dept-form-dialog-toast.test.tsx` (novo), os testes de `accept-invite-page` e `__tests__/app/invite-layout.test.tsx`

**Interfaces:**
- Produces: regras `no-sonner-import` e `no-error-toast-duration` no `check:ui`; todos os `igrpToast(...)` com `id`.

- [ ] **Step 1: Teste das regras novas** em `scripts/check-ui-rules.test.ts`: `import { toast } from "sonner"` viola `no-sonner-import`; `igrpToast({ type: "error", title, duration: 4000 })` viola `no-error-toast-duration`; `igrpToast({ type: "success", title, duration: 4000 })` não viola.
- [ ] **Step 2:** `pnpm vitest run scripts/check-ui-rules.test.ts` → FAIL (regras inexistentes).
- [ ] **Step 3: Acrescente as duas regras `strict`** a `RULES`: `no-sonner-import` (`/from\s+["']sonner["']/g`, mensagem «Use useIGRPToast() do DS, não o sonner.»); `no-error-toast-duration` (um objeto com `type: "error"` seguido de `duration` antes de fechar a chaveta, mensagem «Os toasts de erro não fecham sozinhos: tire o duration.»).
- [ ] **Step 4:** o teste passa; `pnpm check:ui` mostra as violações atuais.
- [ ] **Step 5: Teste de comportamento** `reuses one toast id for every attempt of the same action`: no diálogo de novo departamento com a mutação a falhar duas vezes, `igrpToast` (mock de `useIGRPToast`) é chamado duas vezes com o mesmo `id: "departments.create"`; depois de um sucesso, a terceira chamada usa o mesmo `id` com `type: "success"`.
- [ ] **Step 6:** FAIL (sem `id`).
- [ ] **Step 7: Passe `id` a todos os `igrpToast(`**, no formato das Decisões; sucesso e erro da mesma ação partilham o `id`; tire `duration` dos toasts de erro. Em `accept-invite-page.tsx` troque `toast` do `sonner` por `useIGRPToast().igrpToast` com `id` (`"invite.resend"`, `"invite.accept"`, `"invite.reject"`, `"invite.auto-verify"`). No layout de convite, `IGRPToaster` (sem props) no lugar do `Toaster`.
- [ ] **Step 8:** o teste do Step 5 e os testes de convite passam (atualize os mocks de `sonner` para `useIGRPToast`); `pnpm check:ui` sem violações; `grep -rn "igrpToast({" src | grep -v "id:"` só mostra chamadas cujo `id` está numa linha seguinte (confirme à mão).
- [ ] **Step 9:** `pnpm typecheck` e `pnpm test` verdes. Se `sonner` deixar de ser importado em `src` e nos testes, tire-o de `package.json` (`pnpm remove sonner`) só se nenhum ficheiro o importar.
- [ ] **Step 10: Commit** `refactor(toasts): fixed id per action, no direct sonner (TOASTS#1, TOASTS#3)`.

### Task 2: Texto dos toasts pelo board (TOASTS#2, #4, #5, #6)

**Files:**
- Modify: `src/i18n/messages/pt.json` (chaves lidas pelos `igrpToast` da Task 1); `en.json`/`fr.json` só onde mudam os argumentos ou a forma plural
- Modify: `src/features/roles/components/role-delete-dialog.tsx` e quem o abre (passar o nome)
- Test: `src/__tests__/i18n/toast-copy.test.ts` (novo), `src/__tests__/roles/…` do diálogo de eliminar

**Interfaces:**
- Consumes: os `id` e as chaves da Task 1.
- Produces: `role-delete-dialog` recebe `roleName: string` além do código.

- [ ] **Step 1: Testes de texto** em `toast-copy.test.ts`, com `createTranslator` do `next-intl` sobre `pt.json`:
  - o título de sucesso do novo departamento é «Departamento criado» e o de edição «Departamento atualizado»;
  - o título de erro de eliminar departamento é «Não foi possível eliminar o departamento» e o de criar aplicação «Não foi possível criar a aplicação»;
  - a descrição de perfil eliminado com `{ name: "Gestor de formação" }` é «Gestor de formação foi eliminado.»;
  - as contagens de perfis: (2 atribuídos, 1 removido) → «2 perfis atribuídos, 1 removido.»; (1, 0) → «1 perfil atribuído.»; (0, 2) → «2 perfis removidos.»; permissões (1, 0) → «1 permissão atribuída.»;
  - «{count} selecionado(s)» passa a `=0` «Nenhum selecionado», `one` «1 selecionado», `other` «# selecionados»;
  - nenhum valor de `pt.json` contém «(s)» nem começa por «Erro ao»; nenhum título de toast é só «Erro» nem só o nome da entidade.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Reescreva as mensagens** pelas regras das Decisões. Textos do board, tal e qual: «Upload sem caminho» e «Erro no upload.» → «Não foi possível guardar a fotografia. Tente novamente.» (fotografia do utilizador) e «Não foi possível carregar a imagem. Tente novamente.» (imagem da aplicação); «Perfil tem permissões associadas, mas não foram carregadas.» → «Não foi possível carregar as permissões deste perfil. Feche o diálogo e tente novamente.». Onde a descrição de sucesso repete o título, apague a descrição (a chave e o `description:` da chamada). As contagens usam ICU plural com `=0` e o género do nome (perfil m, permissão f, aplicação f, menu m).
- [ ] **Step 4: Nome em vez de código (TOASTS#5)**: o diálogo de eliminar perfil passa `{ name: roleName }`; quem o abre (`role.tree-row` / `role-tree-list`) passa `role.name || role.code`.
- [ ] **Step 5:** os testes passam; os testes de componentes que procuram os textos antigos são atualizados para os novos.
- [ ] **Step 6:** `pnpm lint:i18n`, `pnpm typecheck`, `pnpm test` verdes.
- [ ] **Step 7: Commit** `fix(i18n): toast titles say what happened (TOASTS#2, #4, #5, #6)`.

### Task 3: Estado com `IGRPStatusBadge`

**Files:**
- Modify: `src/lib/utilities.ts` (`statusClass`, `statusInviteClass` → `entityStatus`, `inviteStatus`)
- Modify (9 locais com `.status-*`): `applications/components/app-card.tsx`, `app-details.tsx`; `departments/components/dept-detail.tsx`; `permissions/components/resource-manage-modal.tsx`; `roles/components/role.tree-row.tsx`; `users/components/columns-shared.tsx` (+ `users-columns.tsx`, `invitations-columns.tsx`); `users/components/user-profile-header.tsx`; `users/components/user-role-dialog.tsx`; `workspace/components/home-apps/app-tile-card.tsx`
- Modify: `oauth-clients/components/oauth-client-badges.tsx` (`ActiveBadge`), `menus/components/menu-sortable-item.tsx` (badge de inativo), `audit/components/access-report-columns.tsx`, `settings-report-columns.tsx`
- Delete: `audit/components/audit-status-badge.tsx`; regras `.status-badge`, `.status-active`, `.status-inactive`, `.status-pending`, `.status-deleted` de `src/styles/app-center.css`
- Modify: `scripts/check-ui-rules.mjs` (+ teste)
- Test: `src/__tests__/lib/utilities.test.ts`, `applications/app-card.test.tsx`, `oauth-clients/…badges` (se existir), `menus/components/menu-sortable-item.test.tsx`, `audit/…columns` (novo caso)

**Interfaces:**
- Produces: `entityStatus(status: string | null | undefined): IGRPStatus` e `inviteStatus(status: string | null | undefined): IGRPStatus` em `src/lib/utilities.ts`; `auditStatus(status: string): IGRPStatus` em `src/features/audit/lib/audit-labels.ts` (substitui a cor em `statusDisplay`, que passa a devolver `{ status, label }`).

- [ ] **Step 1: Testes** em `utilities.test.ts`: `entityStatus` dá `active`, `inactive`, `deleted`, `pending` para `ACTIVE`, `INACTIVE`, `DELETED`, `TEMPORARY`; `" ACTIVE "` → `active`; `""`, `null`, `"X"` → `inactive`. `inviteStatus`: `REJECTED`, `CANCELED` → `deleted`; `PENDING`, `"X"` → `pending`; `""` → `inactive`. Na auditoria: `auditStatus("ACCESS_DENIED")` dá `"error"` e `auditStatus("FOO")` dá `"inactive"`; a célula de estado de uma linha `ACCESS_DENIED` mostra o texto atual de `audit.status.accessDenied`, e a de `"FOO"` mostra «FOO».
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implemente** os mapeamentos das Decisões e troque cada badge por `<IGRPStatusBadge status={…} label={…} />`, com o mesmo rótulo de hoje. Classes de tamanho próprias (`text-[10px]`, `capitalize`) saem; o tamanho é o do DS (`size="sm"`).
- [ ] **Step 4: Apague** `statusClass`, `statusInviteClass`, `AuditStatusBadge` e as regras `.status-*`. Acrescente ao `check:ui` a regra `strict` `no-status-class` (`/\bstatus-(?:active|inactive|pending|deleted)\b/g`, mensagem «Use IGRPStatusBadge.»), com teste.
- [ ] **Step 5:** os testes passam; `pnpm check:ui`, `pnpm typecheck`, `pnpm test` verdes.
- [ ] **Step 6: Commit** `refactor(ui): entity status with IGRPStatusBadge`.

### Task 4: Vazios com `IGRPEmptyState` — departamentos, permissões, perfis

**Files:**
- Delete: `src/features/departments/components/dept-empty-state.tsx`
- Modify: `departments/components/dept-list-tree.tsx`, `dept-sidebar-content.tsx`, `dept-menu.tsx`, `modal/manage-apps-modal.tsx`, `modal/manage-menus-modal.tsx`; `permissions/components/permission-list.tsx`, `resource-manage-modal.tsx`; `roles/components/role-tree-list.tsx`
- Test: `src/__tests__/departments/departments.test.tsx`, `permissions/permission-list.test.tsx`, `roles/roles.test.tsx`

**Interfaces:**
- Consumes: nada das tarefas anteriores.

- [ ] **Step 1: Testes** (um por ficheiro de teste existente): sem departamentos, a área principal mostra um `role="status"` com o título de `departments.empty.main.title` e o botão «Novo departamento»; a lista de permissões vazia mostra `permissions.list.emptyTitle` num `role="status"`; a árvore de perfis com uma pesquisa sem resultados mostra o título de `roles.list.emptyTitle` com `kind="no-results"` (verifique `data-kind="no-results"`).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Troque cada bloco vazio** por `IGRPEmptyState`, com `kind` pela regra das Decisões, o título e a descrição que existem, e o botão em `action`. Os três `variant` de `DepartmentEmptyState` passam a: `main-no-departments` → `first-time` com ação; `sidebar-empty` → `no-data`; `sidebar-no-results` → `no-results`.
- [ ] **Step 4:** testes verdes; chaves sem leitor apagadas dos três catálogos.
- [ ] **Step 5:** `pnpm typecheck`, `pnpm check:ui`, `pnpm test` verdes.
- [ ] **Step 6: Commit** `refactor(ui): empty states with IGRPEmptyState in departments, permissions and roles`.

### Task 5: Vazios com `IGRPEmptyState` — restantes

**Files:**
- Modify: `applications/components/app-list.tsx`, `applications-grid.tsx`; `menus/components/menu-list.tsx`; `profile/components/profile-role-list.tsx`; `users/components/user-role-list.tsx`, `user-applications.tsx`; `workspace/components/home-apps/app-catalog.tsx` (sem apps, sem favoritos, sem resultados), `recently-accessed.tsx`; `audit/components/report-empty-state.tsx` (primitivas `Empty*` → Horizon); `oauth-clients/components/oauth-client-list.tsx`, `service-accounts/components/service-account-list.tsx` (primitivas `Empty*` → Horizon)
- Test: `applications/applications-grid.test.tsx`, `workspace/app-catalog-states.test.tsx`, `audit/components/report-empty-state.test.tsx`, `audit/…/audit-english.test.tsx`, testes das listas OAuth e contas de serviço

- [ ] **Step 1: Testes**: grelha de aplicações filtrada sem resultados → `data-kind="no-results"` com o botão «Limpar filtros»; catálogo sem favoritos → `IGRPEmptyState` com `workspace.catalog.noFavoritesTitle`; relatório filtrado sem linhas → `no-results` com «Limpar filtros», sem filtro → `no-data`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Troque** pela regra das Decisões. As cores próprias do vazio de favoritos (`warning-subtle`) saem: manda o DS. `ReportEmptyState` mantém a API (`filtered`, `onClearFilters`) e passa a compor `IGRPEmptyState`.
- [ ] **Step 4:** testes verdes (atualize os mocks do DS que substituem `Empty*`); chaves sem leitor apagadas.
- [ ] **Step 5:** gates verdes.
- [ ] **Step 6: Commit** `refactor(ui): empty states with IGRPEmptyState across lists`.

### Task 6: Pesquisas do DS — departamentos, permissões, perfis (S18)

**Files:**
- Modify: `departments/components/dept-list-simple-container.tsx`, `dept-menu.tsx`, `dept-sidebar-content.tsx`, `modal/manage-apps-modal.tsx`, `modal/manage-menus-modal.tsx`; `permissions/components/permission-list.tsx`, `resource-manage-modal.tsx`; `roles/components/role-permissions-dialog.tsx`, `role-tree-list.tsx`
- Test: `departments/departments.test.tsx`, `permissions/permission-list.test.tsx`, `roles/roles.test.tsx`, `departments/dept-list-simple-container.test.tsx` (novo)

**Interfaces:**
- Produces: nenhum componente novo; cada ficheiro passa a `IGRPListToolbarSearch`.

- [ ] **Step 1: Testes** `shows every item again when the search is cleared`, um em cada ficheiro de teste listado: escreva um termo na `searchbox` (nome acessível = o placeholder atual, por exemplo «Pesquisar departamento…»), só ficam os itens que contêm o termo; limpe o campo, voltam todos. Em `departments.test.tsx` mantenha `getAllByPlaceholderText(...).length === 1`.
- [ ] **Step 2:** FAIL nos ficheiros que hoje não têm `role="searchbox"` com esse nome, ou no teste novo.
- [ ] **Step 3: Troque** o `div` + `IGRPIcon` + `Input type="search"` por `IGRPListToolbarSearch` (`value`, `onValueChange`, `placeholder`), mantendo o estado e o filtro. Em `dept-sidebar-content` mantenha o indicador `sidebar.filtering`. Em `role-permissions-dialog` ligue `value`/`onValueChange` ao filtro da coluna `name` e tire o botão de limpar próprio, com o `shortcut:` das Decisões. Apague as chaves `searchLabel`, `filterLabel` e `clearFilter` que ficam sem leitor.
- [ ] **Step 4:** testes verdes.
- [ ] **Step 5:** gates verdes.
- [ ] **Step 6: Commit** `refactor(ui): design-system search in departments, permissions and roles (S18)`.

### Task 7: Pesquisas do DS — restantes, e a regra contra a pesquisa feita à mão (S18)

**Files:**
- Modify: `service-accounts/components/scoped-picker-dialog.tsx` (`IGRPInputText` → `IGRPInputSearch` com `label`); `users/components/user-applications.tsx` (`IGRPInputSearch`, `disabled={loading}`); `users/components/user-role-dialog.tsx` (`IGRPInputSearch`, `disabled={!departmentCode}` com `disabledReason` = texto de `roleDialog.selectDepartmentHint`, ligado ao filtro da coluna `name`); `workspace/components/home-apps/app-catalog.tsx` (`InputGroup` → `IGRPInputSearch` com `id`, o atalho «/» foca `document.getElementById(id)`)
- Modify: `scripts/check-ui-rules.mjs` (+ teste)
- Test: `service-accounts/components/scoped-picker-dialog.test.tsx`, `workspace/app-catalog-states.test.tsx`, `users/components/user-applications.test.tsx` (novo)

- [ ] **Step 1: Testes**: `shows every item again when the search is cleared` em `user-applications` (novo) e em `app-catalog-states`; `scoped-picker-dialog` continua a encontrar o campo com `getByLabelText("Filtrar")`; o atalho «/» continua a focar a pesquisa do catálogo (teste existente); em `user-applications`, a pesquisa está desativada enquanto carrega.
- [ ] **Step 2: Teste da regra** `no-hand-made-search`: `<Input type="search"` e `<InputGroupInput type="search"` violam; `<IGRPInputSearch` não viola.
- [ ] **Step 3:** FAIL.
- [ ] **Step 4: Troque** pela regra das Decisões. O `kbd` «/» do catálogo sai (o `IGRPInputSearch` não tem adorno final); registe no commit que o T03 (SP6) decide o adorno. Acrescente a regra `strict` `no-hand-made-search` (`/<(?:Input|InputGroupInput)\b[^>]*type="search"/g`, mensagem «Use IGRPListToolbarSearch ou IGRPInputSearch.»).
- [ ] **Step 5:** testes verdes; `pnpm check:ui` sem violações (as 13 pesquisas de plan.md §2 já trocadas).
- [ ] **Step 6:** gates verdes; chaves sem leitor apagadas.
- [ ] **Step 7: Commit** `refactor(ui): design-system search everywhere (S18)`.

### Task 8: Menus ⋯ com `IGRPRowActions` (R23, S19, M32#2)

**Files:**
- Modify: `users/components/users-columns.tsx`, `invitations-columns.tsx`, `columns-shared.tsx` (apagar `RowActionsMenu`); `oauth-clients/components/oauth-client-columns.tsx` (apagar `BlockedMenuItem`); `service-accounts/components/service-account-columns.tsx`; `departments/components/dept-tree-item.tsx`; `menus/components/menu-sortable-item.tsx`; `roles/components/role.tree-row.tsx`
- Modify: `src/i18n/messages/*.json` (rótulos do board M32; apagar `actionsFor`, `rowActions`, `openMenu`, `openActions` e `tree.openMenu` que ficam sem leitor)
- Test: `oauth-clients/components/oauth-client-columns.test.tsx`, `menus/components/menu-sortable-item.test.tsx`, `users/components/user-list.test.tsx`, `service-accounts/components/service-account-list.test.tsx`

**Interfaces:**
- Produces: cada linha monta `actions: IGRPRowAction[]` (`id`, `label`, `onSelect` ou `href`, `tone`, `disabled`, `disabledReason`, `hidden`) e `<IGRPRowActions itemLabel={…} actions={…} />`.

- [ ] **Step 1: Testes**:
  - `opens and runs a row action with the keyboard` (menu-sortable-item): foco no botão «Ações para Início», Enter abre o `role="menu"`, ArrowDown até «Editar menu», Enter chama `onEdit` com o menu; Escape noutro caso fecha e o foco volta ao gatilho.
  - `names the trigger with the fallback when the row has no name` (user-list): um utilizador sem nome com email `ana@x.cv` tem o gatilho «Ações para ana@x.cv».
  - cliente OAuth com ligação desconhecida: «Desativar» aparece com `aria-disabled` e a razão de `oauthClients.linkUnknown`, e escolher não chama `onToggleActive`.
  - linha do próprio utilizador: só «Gerir», como botão direto (comportamento do DS).
  - utilizador ativo: «Desativar utilizador» é o último item, depois de um separador.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Troque** os 6 menus pela regra das Decisões (itens, ordem e condições de hoje; `Link` → `href`; destrutivas → `tone: "destructive"`; itens condicionais → `hidden`). Rótulos do board M32 nas linhas de utilizadores e de menus. O gatilho `EllipsisVertical` dos departamentos passa a ser o do DS.
- [ ] **Step 4:** testes verdes; chaves sem leitor apagadas.
- [ ] **Step 5:** gates verdes.
- [ ] **Step 6: Commit** `refactor(ui): row menus with IGRPRowActions named after the row (R23, M32#2)`.

### Task 9: Reordenar menus sem arrastar (M32#1)

**Files:**
- Modify: `menus/components/menu-sortable-item.tsx` (ações «Mover para cima» / «Mover para baixo»), `menus/components/menu-list.tsx` (handlers que reutilizam a mesma reordenação do arrasto)
- Modify: `src/i18n/messages/*.json` (`menus.item.moveUp` «Mover para cima», `menus.item.moveDown` «Mover para baixo»)
- Test: `menus/components/menu-sortable-item.test.tsx`, `menus/components/menu-list.test.tsx` (novo caso; crie o ficheiro se não existir)

**Interfaces:**
- Consumes: `actions` de `menu-sortable-item` da Task 8.
- Produces: `MenuSortableItem` recebe `onMoveUp?: (menu) => void` e `onMoveDown?: (menu) => void`; `menu-list` passa-os só quando a reordenação é permitida (a mesma condição do arrasto).

- [ ] **Step 1: Testes**: o primeiro menu de um nível não tem «Mover para cima» e o último não tem «Mover para baixo»; «Mover para baixo» no primeiro chama a mesma mutação de reordenação do arrasto com a ordem nova (o primeiro troca com o segundo) e mostra o toast `reorder.updatedTitle`; numa aplicação `SYSTEM` (onde o arrasto não é permitido) não há nenhuma das duas ações.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implemente** reutilizando a função que hoje trata o fim do arrasto em `menu-list.tsx` (extraia-a para uma função `moveMenu(code, direction: "up" | "down")` no mesmo ficheiro, se for preciso). Ações com `hidden` no primeiro e no último.
- [ ] **Step 4:** testes verdes; gates verdes.
- [ ] **Step 5: Commit** `feat(menus): move up and down without dragging (M32#1)`.

### Task 10: Separadores entre rotas com `IGRPTabs as="nav"`

**Files:**
- Modify: `src/features/accounts/components/accounts-tabs.tsx`, `src/features/users/components/user-details-tabs.tsx`
- Test: `src/__tests__/accounts/accounts-tabs.test.tsx`, `src/__tests__/users/components/user-details-tabs.test.tsx`

- [ ] **Step 1: Testes**:
  - contas: em `/settings/accounts/services/abc`, a ligação «Contas de serviço» tem `aria-current="page"`, a outra não; não há nenhum `role="tab"` nem `role="tablist"`; existe uma `navigation` com o nome de `accounts.tabs.label`.
  - detalhe do utilizador: com `?tab=metadata` a ligação de metadados tem `aria-current="page"` e só o painel de metadados está montado; `?tab=nope` volta ao primeiro; cada ligação tem `href` `?tab=<valor>`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implemente** com `IGRPTabs as="nav" aria-label={…} value={atual} items={…}`. Contas: `value` = o `href` ativo calculado como hoje de `usePathname()`, `items[].content: null`, e `children` por baixo do `IGRPTabs`. Detalhe: `value` = o separador pedido ou o primeiro, `href: "?tab=<valor>"`, `content` = o painel (o DS só monta o atual, o que mantém a carga preguiçosa). Sai o `router.replace`.
- [ ] **Step 4:** testes verdes; gates verdes.
- [ ] **Step 5: Commit** `refactor(ui): route tabs as IGRPTabs nav with aria-current`.

### Task 11: Campos do formulário — `IGRPTagInput` e `IGRPTextarea`

**Files:**
- Delete: `src/components/chip-input.tsx`, `src/components/limited-textarea-field.tsx`, `src/__tests__/components/chip-input.test.tsx`
- Modify: `oauth-clients/components/oauth-client-form-sections.tsx` (2 × `ChipInput` → `IGRPTagInput` via `Controller`, com `label` do DS no lugar do `FormLabel`); `applications/components/app-form.tsx`, `oauth-clients/components/oauth-client-form-sections.tsx`, `service-accounts/components/service-account-identity-card.tsx`, `service-accounts/components/wizard/wizard-identity-step.tsx` (`LimitedTextareaField` → `IGRPTextarea` com `name`, `label`, `maxLength` igual ao de hoje, `showCounter`)
- Modify: `src/i18n/messages/*.json` (apagar `common.chipInput.*`, `common.textarea.*`)
- Test: testes do formulário OAuth (`oauth-clients/…form…`), novo caso no teste do formulário de aplicação

- [ ] **Step 1: Testes**: no formulário OAuth, escrever um URI e Enter acrescenta-o à lista e ao valor do formulário; Backspace com o campo vazio tira o último; no formulário de aplicação, a descrição mostra o contador «0 / 255» e não aceita mais de 255 caracteres.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Troque.** A validação dos URIs continua no schema Zod; o erro do campo passa à prop `error` do `IGRPTagInput`.
- [ ] **Step 4:** testes verdes; gates verdes.
- [ ] **Step 5: Commit** `refactor(forms): IGRPTagInput and IGRPTextarea replace local fields`.

### Task 12: Ligações e «não encontrado»

**Files:**
- Delete: `src/components/button-link.tsx`, `button-link-tooltip.tsx`, `not-found.tsx`
- Modify: `applications/components/app-details.tsx` (`ButtonLink`, `AppCenterNotFound`), `applications/components/app-card.tsx` (2 × `ButtonLinkTooltip`), `users/components/user-profile.tsx` (`AppCenterNotFound`)
- Test: `applications/app-card.test.tsx` (deixe de anular o componente com mock), `users/user-profile-error-guard.test.tsx`

- [ ] **Step 1: Testes**: no cartão de aplicação, a ligação «Ver {nome}» tem `href` do detalhe e a «Abrir {nome}» o URL da aplicação, ambas com nome acessível; no perfil sem utilizador aparece um `role="status"` com o título `users.notFound` num `h2`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Troque** pela regra das Decisões (`IGRPButtonLink` ou `IGRPButton asChild`; `IGRPEmptyState kind="no-results" level={2}`).
- [ ] **Step 4:** testes verdes; gates verdes.
- [ ] **Step 5: Commit** `refactor(ui): design-system links and not-found state`.

### Task 13: Intervalo de datas e ícone do menu (M30, M31)

**Files:**
- Modify: `src/features/audit/components/report-date-range.tsx`; `src/features/menus/components/menu-icon-picker.tsx` (apagar, se o DS cobrir) e `menu-form-dialog.tsx`
- Modify: `src/i18n/messages/*.json` (apagar `audit.period.pickDates`, `clear`, `apply`, `noResults` e `menus.form.searchIcon`, `noIconFound` se ficarem sem leitor)
- Test: `src/__tests__/audit/components/report-date-range.test.tsx`, `src/__tests__/menus/components/menu-form-dialog.test.tsx` (deixe de anular o seletor com mock)

**Interfaces:**
- Consumes: `localDateToYmd`, `ymdToLocalDate`, `todayYmd` de `audit/lib/platform-time` para converter `{from, to}` (ymd) ↔ `DateRange` (Date).

- [ ] **Step 1: Testes**:
  - com `range={{ preset: "custom", from: "2026-10-29", to: "2026-11-05" }}`, o gatilho mostra «29/10/2026 – 05/11/2026» (o formato do DS);
  - ao abrir, aparecem dois meses e o botão «Aplicar período»; «Cancelar» fecha sem chamar `onChange`; escolher dois dias e «Aplicar período» chama `onChange({ preset: "custom", from, to })` com as datas em ymd;
  - os dias depois de hoje estão desativados;
  - no diálogo de menu, o seletor de ícone anuncia o ícone escolhido (o nome acessível do gatilho contém «Home» quando `value="Home"`), e escolher outro ícone atualiza o campo `icon` do formulário.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implemente** pela regra das Decisões. No intervalo, tire o `Popover`, o rascunho e os botões próprios; o `IGRPDatePickerRange` com `confirm` faz isso. Mantenha a nota do fuso (`capeVerdeTime`) por baixo.
- [ ] **Step 4:** testes verdes; gates verdes.
- [ ] **Step 5: Commit** `refactor(ui): date range and icon picker from the DS (M30, M31)`.

### Task 14: Código e chaves mortas (TOASTS#7) e fecho

**Files:**
- Delete: `src/features/files/use-file-upload.ts`; `src/features/users/components/user-details.tsx` (reexport sem importador); `src/app/(auth)/logout/logout-flow.tsx` só depois de confirmar com `grep -rn "logout-flow\|LogoutFlow" src` que nada o importa, nem os testes
- Modify: `src/i18n/messages/*.json`: apagar `common.fileUpload.{placeholder,pick,imageFormats,otherFormats,maxSize,previewAlt,remove}` (ficam `tooLarge` e `notImage`), `users.editForm`, `users.deleteDialog`, e as tarefas do workspace em inglês fora do catálogo (TOASTS#7), se ainda existirem
- Modify: `docs/refactor/v3/validation.md` (marcar os critérios SP1 com os SHAs)

- [ ] **Step 1:** `grep` confirma zero leitores de cada ficheiro e chave a apagar (lembre que as chaves se leem como `useTranslations("ns")` + `t("folha")`, e que há chaves dinâmicas como `` t(`kind.${k}`) ``: verifique a folha e o namespace).
- [ ] **Step 2: Apague.** `pnpm lint:i18n`, `pnpm typecheck`, `pnpm check:ui`, `pnpm test` verdes.
- [ ] **Step 3: Verificação na app** (controlador, com o painel do navegador e o servidor `application-center-preview`): em pré-visualização, `/settings/accounts/clients` abre e os separadores têm `aria-current`; nenhum erro novo na consola. Os ecrãs que precisam de dados da API não abrem em pré-visualização (registado no SP0); o que não se pôde ver fica escrito no relatório.
- [ ] **Step 4: `validation.md`**: marque os 6 critérios SP1 com o commit de cada um. Um critério que não se pôde confirmar fica por marcar, com a razão.
- [ ] **Step 5: Commit** `chore: remove dead code and i18n keys (TOASTS#7); tick SP1 in validation.md`.
