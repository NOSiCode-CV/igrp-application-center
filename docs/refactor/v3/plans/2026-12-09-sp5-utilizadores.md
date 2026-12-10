# SP5 · Utilizadores e perfis — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a lista de utilizadores (T08), o detalhe do utilizador (T09), as confirmações de utilizador (M23, M25), a atribuição de perfis (M22, M18, M19) e os diálogos de perfil (M08, M09, M10) seguem os boards e os componentes do DS v3.

**Architecture:** primeiro as confirmações partilhadas (M23 e cancelar convite), porque a lista e o detalhe as usam. Depois a lista (T08) e o detalhe (T09: casca, separador Perfis, separador Sessões). A seguir a atribuição: `IGRPAssignmentDialog` para utilizadores e para contas de serviço, e `IGRPScopedPickerDialog` para as permissões diretas; sai o seletor local. Por fim os diálogos de perfil, que vivem no separador Perfis do departamento. As ações em `src/actions/*.ts` não mudam, salvo onde a tarefa o diz.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, react-hook-form + Zod v4, next-intl 4, TanStack Query 5, Vitest 5 + Testing Library, `@igrp/igrp-framework-react-design-system` `0.3.0-next.1`, `@igrp/framework-next-ui` `0.3.0-next.4`.

**Spec:** [requirements.md](../requirements.md) §7 «SP5» e D6; linhas T08, T09, M08–M10, M22, M18, M19, M23 e M25 em [plan.md](../plan.md) §1 (linhas 29–30 e 35–38), §2 (linha 57) e §4 (linhas 91 e 94); critérios em [validation.md](../validation.md) «SP2 a SP6»; achados T08#1–T08#6, T09#1–T09#8, M08#1–M08#2, M09#1, M09#2, M09#5, M10#1, M18#1, M19#1, M22#1–M22#3, M23#1 e M25#1–M25#3 em `design/briefing/problemas.md` (raiz do workspace, linhas 1777–1890), e os sistémicos S1–S4, S9–S11, S14, S16–S18, S20, S21, S23–S25 e S27. Boards: canvas «Application Center v3», ficheiros `project/T08Utilizadores.dc.html`, `T09Detalhe.dc.html`, `M08Perfil.dc.html` (M08, M09), `M22Atribuir.dc.html` (M22, M18, M19, M10) e `M23Confirmacoes.dc.html` (M23, M25, cancelar convite).

**Ramo:** `refactor/app-center-v3-sp5-utilizadores`, cortado de `refactor/app-center-v3` em 563d1d0 (D7). Já existe.

## Global Constraints

- Pacotes: `@igrp/*` em `0.3.0-next.*` (tag `next`); Next.js `16.4.6`; React `19.3.1`; Node `>=24.22.2`; `pnpm` `12.15.0`. O DS fica em `0.3.0-next.1` até ao fim do SP5.
- UI só de `@igrp/igrp-framework-react-design-system`: Horizon (`IGRP*`) primeiro, primitiva só se não houver Horizon. Tokens só de `/tokens`. Nunca `npx shadcn add`.
- Sem wrapper nem cópia local de um componente do DS (R29). Um contorno temporário leva `// shortcut: <limite>, <quando mudar>`.
- Regras de design: `.interface-design/system.md` R01–R48; voz PT-PT (R32): sentence case, «Guardar», nunca «Salvar», sem «Você», «ligação» e não «link»/«URL», «Pesquisar» e não «Procurar». Carregamentos no gerúndio PT-PT com reticências «…» (U+2026): «A guardar…», «A desativar…», nunca «Guardando...».
- Texto do utilizador em `src/i18n/messages/pt.json`, nos namespaces `users` e `roles`. `en.json` e `fr.json` têm exatamente as mesmas chaves, com o mesmo sentido. As mensagens com plural incluem `=0`. Uma chave que fica sem leitor sai dos 3 catálogos na mesma tarefa.
- Confirmações: `IGRPAlertDialog`. Eliminar = `variant="destructive"` + `confirmText`; desativar = `variant="destructive"` sem `confirmText`; ativar = `variant="primary"`. A ação devolve uma Promise e, se falhar, lança um erro: o diálogo fica aberto com a mensagem (R20). O título nomeia a entidade e o botão diz verbo e objeto, nunca «Confirmar».
- Foco: `focus-visible:focus-ring`; texto de ligação: `text-link`; o `check:ui` bloqueia `ring-ring`, `ring-primary/*`, `text-primary` em texto, `space-x/y-*`, `text-[10px]` e cores literais.
- Formatação: Biome. Não corras `pnpm lint` (altera `docs/`); usa `npx biome check --write <ficheiros>`. O CI corre `biome ci .`.
- O modo de pré-visualização (`IGRP_PREVIEW_MODE=true`, `AUTH_PROVIDER=none`) não deve partir mais do que já parte hoje. O `callbackUrl` continua sanitizado.
- Quando o board contraria o DS, manda o DS, e a diferença fica na mensagem do commit.
- `pnpm test` fica 100 % verde no fim de cada tarefa.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Comandos

- Um ficheiro de teste: `pnpm vitest run <caminho>`.
- Gates: `pnpm typecheck`, `pnpm check:ui`, `pnpm lint:i18n`, `pnpm exec biome ci .`, `pnpm test`. A suite completa demora entre 5 e 10 minutos: corre-a no fim de cada tarefa, não a cada passo.

## Decisões deste plano

- **Motivo dos perfis fica fora do ecrã (D6).** `addRolesToUser(id, dept, { roles, expiresAt? })` e `removeRolesFromUser(id, dept, codes)` não aceitam motivo. O board pede «Motivo (opcional)» com «Fica registado na auditoria» em M22 e ao revogar; prometer auditoria que não acontece é pior do que não pedir. `IGRPAssignmentDialog` sem `showReason`; revogar perfil sem campo de motivo. Já está no pedido à API ([plan.md](../plan.md) §4, linha 91). Terminar sessão mantém o motivo obrigatório: `killSession` aceita-o.
- **O superadministrador não se revoga.** O perfil de superadministrador tem o código `DEPT_IGRP.superadmin` (backend: `ConfigurationService.SUPER_ADMIN_ROLE`), e a API recusa a revogação com `IGRP_AUTH_ROOT_PROTECTED`. Na linha desse perfil não há menu ⋯; a célula de ações diz «Único superadministrador: não pode ser revogado». A constante vive em `src/features/roles/role-constants.ts` (`SUPER_ADMIN_ROLE_CODE`).
- **Atribuir só acrescenta (M22).** `IGRPAssignmentDialog` mostra os perfis já atribuídos marcados, bloqueados e com «Já atribuído» (`assigned`), e `onConfirm` devolve só os novos. Retirar um perfil é o «Revogar perfil» do menu da linha (T09). Sai a sincronização adicionar+retirar do `user-role-dialog.tsx`, com `role-diff.ts`.
- **Um só diálogo para atribuir perfis (T09#2, M18).** Utilizador e conta de serviço usam `IGRPAssignmentDialog` com o âmbito «Departamento» e `showValidity` (`validUntil` → `expiresAt`). As permissões diretas da conta de serviço (M19) e o passo de acesso do wizard usam `IGRPScopedPickerDialog`. Sai `src/features/service-accounts/components/scoped-picker-dialog.tsx` com o seu teste (S17).
- **Dados que a API não dá ficam fora do ecrã (D6).** Saem a coluna «Perfis» (contagem) da lista de ativos e a coluna «Válido até» da tabela de perfis do utilizador: `IGRPUserDTO` não tem contagem e `RoleDTO` não tem validade. Sai «Alterar validade» do menu da linha (não há API para mudar a validade).
- **Departamento pelo nome (M25#3).** A tabela de perfis do utilizador e o título de revogar mostram o nome do departamento. O nome vem da lista de departamentos que a app já carrega (`useDepartments`); sem correspondência, mostra o código.
- **Separadores da lista no URL (T08).** `IGRPTabs as="nav"` com `href` `?tab=active` (por omissão), `?tab=pending` e `?tab=canceled`, e contagem em `badge` («Ativos 42», «Pendentes 3»; «Cancelados» sem contagem). O separador ativo vem de `useSearchParams`, como em `user-details-tabs.tsx`.
- **Detalhe com `IGRPDetailPage` (T09#1, S25).** `back` «Voltar a Utilizadores» → `/settings/users`; `entity` com avatar (botão «Alterar fotografia de {name}», T09#4), título editável (`editableTitle`, rótulo «Nome», erro «Indique o nome.», T09#5), estado em `IGRPStatusBadge`, email em `subtitle`, e `secondaryActions` «Copiar email» e «Desativar utilizador»/«Ativar utilizador» (escondido para o próprio). Os 7 separadores atuais mantêm-se (o board desenha 3, mas os outros são funcionalidade em uso), passados em `tabs` com `href`; o painel ativo é o `children`. Sai `user-details-header.tsx`. Se `editableTitle` ou o avatar não couberem no `IGRPEntityHeader`, o contorno leva `shortcut:`.
- **Permissões do perfil com `IGRPDataTable` (M10).** `IGRPFormDialog size="lg"` com `IGRPInputSearch` e `IGRPDataTable` com `rowSelection`/`onRowSelectionChange`, `getRowId` e `getRowLabel` (caixas «Selecionar {código}»), paginação «Linhas por página». Saem `SelectableDataTable`, `useMembershipEditor`, `saveMembership` e `permission-diff.ts` se ficarem sem uso, com os seus testes.
- **Eliminar perfil com `confirmText` (M09, S20).** `IGRPAlertDialog variant="destructive" confirmText={role.code}`. O diálogo só fecha quando a eliminação corre bem (M09#5).
- **Fora do SP5:** M20 e M24 não têm board; não há API para eliminar utilizadores (M24). O breadcrumb em PT (S1) é transversal e fica para o SP6. A página `/profile` não muda.

## Tasks

### Task 1: Confirmações de estado e de convite (M23, T08#3)

**Files:**
- Modify: `src/features/users/components/user-list.tsx` (diálogos de estado e de cancelar convite), `src/features/users/components/user-status-toggle.tsx`
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/users/components/user-status-toggle.test.tsx`, `src/__tests__/users/components/user-list.test.tsx`

**Interfaces:**
- Produces: chaves `users.statusDialog.*` (deactivate/activate: `title`, `description`, `action`, `pending`) e `users.invitations.cancelDialog.*` (`title`, `description`, `action`, `keep`, `pending`), usadas pela lista (Task 2) e pelo detalhe (Task 3).

- [ ] **Step 1: Testes.** `user-status-toggle.test.tsx`: `deactivate names the user and the consequence` — título «Desativar Ana Lopes?», descrição «O utilizador deixa de poder entrar na plataforma. As atribuições de perfil são mantidas e pode reativar a conta mais tarde.», botão «Desativar utilizador»; `activate uses the primary action` — «Ativar Ana Lopes?», «O utilizador volta a poder entrar com os perfis que já tinha.», «Ativar utilizador»; `keeps the dialog open when the update fails` — a mutação rejeita, o diálogo continua aberto. `user-list.test.tsx`: `cancel invitation dialog names the email` — título «Cancelar o convite?», descrição «O convite para rui.monteiro@organizacao.cv deixa de funcionar. Para dar acesso a esta pessoa, terá de enviar um novo convite.», botões «Cancelar convite» e «Manter convite».
- [ ] **Step 2:** `pnpm vitest run` nos 2 ficheiros → FAIL.
- [ ] **Step 3: Implementar.** Os dois sítios usam `IGRPAlertDialog` com as chaves novas. Desativar e cancelar convite: `variant="destructive"`; ativar: `variant="primary"`. Carregamentos «A desativar…», «A ativar…», «A cancelar…». A ação lança o erro para o diálogo ficar aberto (R20). As chaves antigas sem leitor saem (incluindo `users.deleteDialog.*` se só servia de texto, e os «Desativando...», «Ativando...», «Cancelando...»).
- [ ] **Step 4:** testes → PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(users): status and cancel-invitation confirmations (M23, T08#3)`.

### Task 2: Lista de utilizadores (T08)

**Files:**
- Modify: `src/app/(igrp)/(home)/settings/users/page.tsx` (`generateMetadata`), `src/features/users/components/user-list.tsx`, `users-columns.tsx`, `invitations-columns.tsx`
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/users/components/user-list.test.tsx`

**Interfaces:**
- Consumes: Task 1 (diálogos).

- [ ] **Step 1: Testes.** `tabs are links that keep the tab in the URL` — 3 ligações «Ativos», «Pendentes», «Cancelados» com `href` `?tab=active|pending|canceled`, a ativa com `aria-current="page"`, e com `?tab=pending` aparece a tabela de convites; `the user name links to the detail` — «Ana Lopes» é ligação para `/settings/users/{id}`; `pending invitations show email, department and expiry` — colunas «Email», «Departamento», «Expira em», sem avatar; sem `expiry` a célula mostra «—»; `invitation menu uses sentence case` — itens «Copiar ligação do convite», «Reenviar convite», «Cancelar convite», menu «Ações para o convite de {email}»; `copying the link shows one toast` — toast «Ligação copiada» sem descrição; se `navigator.clipboard.writeText` rejeita, «Não foi possível copiar» · «Copie a ligação manualmente.».
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** `IGRPTabs as="nav"` com `href` e `badge` (ver Decisões). Coluna Nome = `Link` com o avatar (T08#1), «Gerir» fica no menu. Colunas dos convites pendentes «Email», «Departamento» (`department.description`), «Expira em» (`expiry`, data curta pt) (T08#2). Ações do convite e toasts (T08#6). Subtítulo «Convide utilizadores e faça a gestão das contas e dos acessos.» (T08#5). `generateMetadata` com `getTranslations` → título «Utilizadores» e a descrição (T08#4). `IGRPDataTable` com `mobile` (cartões a 375 px com o estado visível, S4) e `getRowLabel`. O aviso de dados desatualizados feito à mão passa a `IGRPInlineError` ou `IGRPAlert` do DS. Sai o `Tabs` primitivo.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(users): users list on DS tabs and columns (T08)`.

### Task 3: Casca do detalhe do utilizador (T09)

**Files:**
- Modify: `src/app/(igrp)/(home)/settings/users/[id]/page.tsx` (`generateMetadata` com o nome), `src/features/users/components/user-detail-view.tsx`, `user-details-tabs.tsx`, `user-avatar-uploader.tsx`, `user-name-editor.tsx`, `user-signature.tsx`
- Delete: `src/features/users/components/user-details-header.tsx`
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/users/components/user-details-tabs.test.tsx`, `user-name-editor.test.tsx`, novo `src/__tests__/users/components/user-detail-view.test.tsx`

**Interfaces:**
- Consumes: Task 1 (`users.statusDialog.*`).

- [ ] **Step 1: Testes.** `user-detail-view.test.tsx`: `shows back link, name, status and one h1` — ligação «Voltar a Utilizadores» → `/settings/users`, um só `h1` com o nome, badge «Ativo»; `more actions hold copy email and deactivate` — menu «Mais ações para {name}» com «Copiar email» e «Desativar utilizador»; para o próprio utilizador não há «Desativar utilizador»; `avatar button names the action` — botão «Alterar fotografia de {name}». `user-name-editor.test.tsx`: `empty name shows a linked error` — campo «Nome» com `aria-invalid` e «Indique o nome.» ligado por `aria-describedby`. `generateMetadata` dá «{name}» (o sufixo vem do layout).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar** `IGRPDetailPage` como nas Decisões, com `status` `loading`/`not-found`/`error`/`ready` (referência: `src/features/service-accounts/components/service-account-detail.tsx`). Separadores em `tabs` com `href` `?tab=`; o painel ativo mantém o `ErrorBoundary` + `Suspense` atual. Assinatura: «Assinatura usada em documentos oficiais.» e «PNG ou JPG, até 5 MB.» (T09#7). A 375 px o DS empilha o cabeçalho (T09#3); confirma no browser e regista se não empilhar.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(users): user detail on IGRPDetailPage (T09)`.

### Task 4: Separador Perfis do utilizador e revogar (T09, M25)

**Files:**
- Create: `src/features/roles/role-constants.ts` (`export const SUPER_ADMIN_ROLE_CODE = "DEPT_IGRP.superadmin"`)
- Modify: `src/features/users/components/user-role-list.tsx`
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: novo `src/__tests__/users/components/user-role-list.test.tsx`

**Interfaces:**
- Consumes: `useUserRoles(id)`, `useRemoveUserRole`, `useDepartments`.
- Produces: um botão «Atribuir perfis» que abre o diálogo da Task 5 (`onAssign` ou estado local; a Task 5 liga o diálogo).

- [ ] **Step 1: Testes.** `lists the viewed user's roles, not the signed-in user's` — com `useUserRoles` e `useGetCurrentUserRoles` a devolver listas diferentes, a tabela mostra a do utilizador visto; `shows department names` — colunas «Perfil», «Departamento», com «Recursos Humanos» e não `DEPT_RH`; `the superadmin role cannot be revoked` — a linha `DEPT_IGRP.superadmin` não tem menu e mostra «Único superadministrador: não pode ser revogado»; `revoke asks with the department name` — menu «Ações para o perfil Gestor» → «Revogar perfil» → título «Revogar «Gestor» de Tânia dos Santos no departamento Recursos Humanos?», descrição «Perde as permissões que este perfil lhe dá. Pode voltar a atribuí-lo depois.», botão «Revogar perfil», sem campo de motivo; `empty state invites to assign` — «Sem perfis» · «Este utilizador ainda não tem perfis. Atribua um perfil para lhe dar acesso.» com «Atribuir perfis».
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** `useUserRoles(id)` em vez de `useGetCurrentUserRoles` (bug). Introdução «Perfis que dão acesso a este utilizador.» e botão «Atribuir perfis». `IGRPDataTable` com `IGRPRowActions` (`itemLabel` = nome do perfil, ação «Revogar perfil» `tone="destructive"`). Revogar: `IGRPAlertDialog variant="destructive"`, carregamento «A revogar…» (T09#6), lança o erro se falhar. O toast de anular atual mantém-se se continuar a funcionar com `addRolesToUser`. Saem `Button`/`Badge` shadcn e os cartões feitos à mão.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(users): roles tab on the data table, superadmin protected (T09, M25)`.

### Task 5: Atribuir perfis a um utilizador (M22)

**Files:**
- Create: `src/features/users/components/user-assign-roles-dialog.tsx`
- Modify: `src/features/users/components/user-role-list.tsx` (abre o diálogo)
- Delete: `src/features/users/components/user-role-dialog.tsx`, `src/features/users/lib/role-diff.ts` e os testes `user-role-dialog.test.tsx`, `user-role-dialog-search.test.tsx`, `src/__tests__/users/lib/role-diff.test.ts`
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: novo `src/__tests__/users/components/user-assign-roles-dialog.test.tsx`

**Interfaces:**
- Consumes: `useDepartments`, `useRoles(dept)`, `useUserRoles(id)`, `useAddUserRole`.
- Produces: `UserAssignRolesDialog({ userId, userName, open, onOpenChange })`.

- [ ] **Step 1: Testes.** `already assigned roles are checked and locked` — com «Gestor» atribuído, a caixa está marcada e desativada, com «Já atribuído»; `sends only new roles with the validity` — escolher «Formador» e uma data → `addRolesToUser` recebe `{ roles: ["RH_FORMADOR"], expiresAt }` e nunca chama `removeRolesFromUser`; `names the user in the title` — «Atribuir perfis a Tânia dos Santos»; `shows retry when roles fail to load` — «Não foi possível carregar a lista.» + «Tentar novamente»; `no reason field` — não há campo «Motivo».
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar** com `IGRPAssignmentDialog` (ver Decisões): `scopeLabel` «Departamento», `scopes` dos departamentos, `items` = `useRoles(scope)`, `assigned` = códigos de `useUserRoles(id)` nesse departamento, `showValidity`, sem `showReason`, `confirmLabel` «Atribuir perfis», `emptyText` «Este departamento não tem perfis.», `loadError` com `onRetry`. Lê `scoped-picker.js` para confirmar o formato de `validUntil` e converte para o `expiresAt` que a API espera. Textos do DS onde o DS os traz (contador, pesquisa); regista as diferenças com o board.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(users): assign roles with IGRPAssignmentDialog (M22)`.

### Task 6: Seletores da conta de serviço (M18, M19)

**Files:**
- Modify: `src/features/service-accounts/components/role-picker-dialog.tsx`, `permission-picker-dialog.tsx`, `service-account-roles-section.tsx`, `service-account-permissions-section.tsx`, `wizard/wizard-access-step.tsx`
- Delete: `src/features/service-accounts/components/scoped-picker-dialog.tsx`, `src/__tests__/service-accounts/components/scoped-picker-dialog.test.tsx`
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: os testes existentes de `src/__tests__/service-accounts/` que cobrem estes ficheiros (adaptar), mais `role-picker-dialog.test.tsx` novo se não existir

**Interfaces:**
- Consumes: o padrão da Task 5.

- [ ] **Step 1: Testes.** `role picker locks roles the account already has` (como na Task 5, com «Já atribuído»); `permission picker explains direct permissions` — nota «As permissões diretas ficam na conta mesmo que lhe retire um perfil. Para facilitar a gestão, dê acesso através de perfis.» (M19#1); `picker error offers retry and a precise empty text` — «Não foi possível carregar a lista.» + «Tentar novamente»; vazio «Este departamento não tem perfis.» (M18#1).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** Perfis → `IGRPAssignmentDialog`; permissões e wizard → `IGRPScopedPickerDialog`. Os `id` numéricos atuais passam a `string` no `getId`. Sai o seletor local.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(service-accounts): DS scoped pickers for roles and permissions (M18, M19)`.

### Task 7: Terminar sessão (M25, T09#8)

**Files:**
- Modify: `src/features/users/components/user-sessions-tab.tsx`
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/users/components/user-sessions-tab.test.tsx`

- [ ] **Step 1: Testes.** `ending a session needs a reason` — título «Terminar a sessão de Tânia dos Santos?», descrição «O utilizador sai da plataforma de imediato e tem de iniciar sessão novamente.», campo «Motivo» com ajuda «Fica registado na auditoria.»; sem motivo o botão «Terminar sessão» não envia; com motivo chama `killUserSession(sessionId, motivo)`; `keeps the dialog open when the request fails`; `empty state explains` — «Sem sessões ativas» · «Este utilizador não tem nenhuma sessão iniciada neste momento.».
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar** com `IGRPAlertDialog variant="destructive" reason="required"`; o motivo chega em `onAction({ reason })`. Estado vazio com `IGRPEmptyState`. Saem as primitivas `AlertDialog` e o `Input` com `Label` sem `htmlFor` (M25#1).
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(users): end session with a required reason (M25)`.

### Task 8: Criar, editar e eliminar perfil (M08, M09)

**Files:**
- Modify: `src/features/roles/components/role-form-dialog.tsx`, `role-delete-dialog.tsx`, `role-schemas.ts`
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/roles/roles.test.tsx`, novo `src/__tests__/roles/role-delete-dialog.test.tsx`

- [ ] **Step 1: Testes.** `role form marks required fields and names the department` — título «Novo perfil», descrição «O perfil fica em Recursos Humanos e agrupa permissões que pode atribuir a utilizadores.», «Nome» e «Código» com `aria-required`, ajuda do código «Use apenas maiúsculas, números e _ (ex.: RH_GESTOR).», erro vazio «Indique o código.», botão «Criar perfil»; em edição «Editar perfil», código só de leitura com «O código não muda depois de criado.», botão «Guardar alterações»; `delete asks for the code and names the role` — título «Eliminar o perfil «permission fdl test»?», descrição «Os utilizadores com este perfil perdem as permissões que ele concede. Não é possível anular.», o botão «Eliminar perfil» só ativa com o código escrito; `delete failure keeps the dialog open with the typed code` (M09#5); sucesso → toast «Perfil eliminado» · «{name} foi eliminado.».
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** Formulário em `IGRPFormDialog size="md"` + `IGRPDialogFormFooter` à volta do react-hook-form atual (referência: `dept-form-dialog.tsx`); campos do DS (`IGRPInputText`, `IGRPTextarea`, `IGRPCombobox` para o perfil-pai e o estado, se existirem hoje). Eliminar: `IGRPAlertDialog variant="destructive" confirmText={code}`.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(roles): role form and delete dialogs on the DS (M08, M09)`.

### Task 9: Permissões do perfil (M10)

**Files:**
- Modify: `src/features/roles/components/role-permissions-dialog.tsx`
- Delete se ficarem sem uso: `src/components/data-table/selectable-data-table.tsx`, `use-membership-editor.ts`, `src/features/roles/permission-diff.ts` e os testes `src/__tests__/components/data-table/use-membership-editor.test.ts`, `src/__tests__/roles/permission-diff.test.ts`
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/roles/role-permissions-dialog.test.tsx`

- [ ] **Step 1: Testes.** `title names the role and the counter is plural` — «Permissões de Gestor»; contador «Nenhuma selecionada» / «1 selecionada» / «2 selecionadas»; `row checkboxes name the permission` — «Selecionar users.read»; `saves additions and removals` — marcar uma e desmarcar outra chama adicionar e retirar uma vez cada; botão «Guardar permissões»; pesquisa «Pesquisar permissões».
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar** como nas Decisões. O cálculo do que entra e sai fica numa função pequena no próprio ficheiro, se `permission-diff.ts` sair.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(roles): role permissions on the DS data table (M10)`.

## Review Focus

1. O único superadministrador não pode ser revogado: a linha não tem ação e diz porquê (T09#6 do spec). (Task 4, teste `the superadmin role cannot be revoked`.)
2. Perfis já atribuídos aparecem marcados e bloqueados, e atribuir nunca retira perfis. (Task 5, testes `already assigned roles are checked and locked` e `sends only new roles with the validity`.)
3. Terminar sessão exige motivo, e o motivo chega à API. (Task 7, teste `ending a session needs a reason`.)
4. O separador Perfis mostra os perfis do utilizador visto, não os de quem tem a sessão. (Task 4, teste `lists the viewed user's roles, not the signed-in user's`.)
5. Uma ação que falha deixa o diálogo aberto: desativar, revogar, terminar sessão, eliminar perfil (com o código escrito). (Tasks 1, 4, 7 e 8.)
6. O separador da lista sobrevive a recarregar e ao «Voltar» do browser. (Task 2, teste `tabs are links that keep the tab in the URL`.)
7. Copiar a ligação do convite sem acesso à área de transferência mostra o erro e não o sucesso. (Task 2, teste `copying the link shows one toast`.)
