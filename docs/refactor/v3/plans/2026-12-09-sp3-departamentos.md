# SP3 · Departamentos — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a página de departamentos (T10), a árvore em ecrãs estreitos (O1) e os diálogos de departamento e de menu (M02–M07) seguem os boards e os componentes do DS v3. Há uma só árvore, acessível por teclado, a mesma em 1440 px e em 375 px.

**Architecture:** primeiro o modelo da árvore (mapeador para `IGRPTreeViewItem`) e a troca da árvore feita à mão por `IGRPTreeView`. Depois o painel: `IGRPResponsivePanel` substitui o `Drawer`, o `Sheet` e o `<aside>` que hoje montam o mesmo conteúdo 3 vezes. Seguem os diálogos, um por tarefa: departamento (`IGRPFormDialog`), eliminar (`IGRPAlertDialog`), aplicações e menus (`IGRPAssignmentList`) e menu. Os textos que não pertencem a nenhum diálogo ficam para uma tarefa de catálogo. As ações em `src/actions/departments.ts` não mudam.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, react-hook-form + Zod v4, next-intl 4, TanStack Query 5, Vitest 5 + Testing Library, `@igrp/igrp-framework-react-design-system` `0.3.0-next.1`, `@igrp/framework-next-ui` `0.3.0-next.4`.

**Spec:** [requirements.md](../requirements.md) §7 «SP3»; linhas T10, O1 e M02–M07 em [plan.md](../plan.md) §1 (linhas 24–28); critérios em [validation.md](../validation.md) «SP2 a SP6»; achados T10#1–T10#9, M02#1–M07#1 e O1#1–O1#2 em `design/briefing/problemas.md` (raiz do workspace, linhas 1620–1710), e os sistémicos S1, S3, S8, S10–S14, S16, S18–S22, S24, S25 e S27 (linhas 1427–1502).

**Ramo:** `refactor/app-center-v3-sp3-departamentos`, cortado de `refactor/app-center-v3` (D7). Já existe.

## Global Constraints

- Pacotes: `@igrp/*` em `0.3.0-next.*` (tag `next`); Next.js `16.4.6`; React `19.3.1`; Node `>=24.22.2`; `pnpm` `12.15.0`. O DS fica em `0.3.0-next.1` até ao fim do SP3.
- UI só de `@igrp/igrp-framework-react-design-system`: Horizon (`IGRP*`) primeiro, primitiva só se não houver Horizon. Tokens só de `/tokens`. Nunca `npx shadcn add`.
- Sem wrapper nem cópia local de um componente do DS (R29). Um contorno temporário leva `// shortcut: <limite>, <quando mudar>`.
- Regras de design: `.interface-design/system.md` R01–R48; voz PT-PT (R32): sentence case, «Guardar», nunca «Salvar», sem «Você», sem «tu».
- Texto do utilizador em `src/i18n/messages/pt.json`, no namespace da feature. `en.json` e `fr.json` têm exatamente as mesmas chaves. As mensagens com plural incluem `=0`. Uma chave que fica sem leitor sai dos 3 catálogos na mesma tarefa.
- Foco: `focus-visible:focus-ring`; texto de ligação: `text-link`; o `check:ui` bloqueia `ring-ring`, `ring-primary/*`, `text-primary` em texto, `space-x/y-*`, `text-[10px]` e cores literais.
- Formatação: Biome. Não corras `pnpm lint` (altera `docs/`); usa `npx biome check --write <ficheiros>`. O CI corre `biome ci .`.
- O modo de pré-visualização (`IGRP_PREVIEW_MODE=true`, `AUTH_PROVIDER=none`) não deve partir mais do que já parte hoje (o layout devolve «Não autorizado» desde antes do SP2).
- Quando o board contraria o DS, manda o DS, e a diferença fica na mensagem do commit.
- `pnpm test` fica 100 % verde no fim de cada tarefa.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Comandos

- Um ficheiro de teste: `pnpm vitest run <caminho>`.
- Gates: `pnpm typecheck`, `pnpm check:ui`, `pnpm lint:i18n`, `pnpm exec biome ci .`, `pnpm test`. A suite completa demora cerca de 5 minutos: corre-a no fim de cada tarefa, não a cada passo.

## Decisões deste plano

- **Já feito, fora do SP3:**
  - M03#1: o `IGRPAlertDialog` do DS `0.3.0-next.1` só mostra «O texto não coincide» depois do blur (`alert-dialog.js:328`). O diálogo de eliminar departamento já o usa.
  - T10#4: os toasts de permissões dos menus já não estão em PT-BR (não há «salvas» nem «Salvar» em `src`).
- **Eliminar um departamento elimina a subárvore.** A API (`DeleteDepartmentCommandHandler`) elimina os subdepartamentos e os perfis de cada um, e termina as sessões dos utilizadores afetados. Não recusa. Por isso o diálogo diz quantos subdepartamentos vão também, e o código de confirmação continua obrigatório. Não se bloqueia a ação: isso inventaria uma regra que a API não tem.
- **Estado do painel em 2 variáveis.** Em modo `inline` (≥ lg), `IGRPResponsivePanel` devolve `null` quando `open` é falso (`responsive-panel.js:182`). Por isso a página guarda `wideOpen` (começa `true`) e `narrowOpen` (começa `false`), e passa ao painel a do modo atual. Escolher um departamento fecha só `narrowOpen`. O modo vem de `useIsWide()`, um hook com `useSyncExternalStore` sobre `matchMedia("(min-width: 1024px)")` e `getServerSnapshot = () => false`. O `useIsMobile` do DS não serve: corta em `md`, não em `lg`.
- **O botão «Departamentos» aparece em todas as larguras.** Em ≥ lg, se o administrador fechar a coluna, é o botão que a reabre. O painel recebe `trigger` com o `id` do botão, e põe nele `aria-controls` e `aria-expanded` (O1#2).
- **Sem `IGRPDetailPage` no detalhe.** O departamento escolhido é estado do cliente; não há rota `/settings/departments/[code]`. O detalhe continua um painel ao lado da árvore. Custo se estiver errado: criar a rota no SP6.
- **Separadores sem ida ao servidor (S3).** O `?tab=` fica no URL, mas muda com `window.history.replaceState`, que o Next 16 sincroniza com `useSearchParams` sem pedido ao servidor. Sai o `router.replace`.
- **Aplicações e menus com `IGRPAssignmentList mode="batch"`.** Ligar uma aplicação ou um menu a um departamento dá acesso, por isso é `batch` (caixas de seleção, Guardar, motivo opcional), não `immediate`. Isto resolve S12 (sem diálogo «não pode ser desfeita») e S13 (sem botão destrutivo pintado à mão). O tipo da aplicação vai na `description` do item («Interna», «Sistema»). O DS não tem badge por linha; a diferença fica no commit.
- **Seletor de tipo de menu (M06#2).** O achado manda: cada botão avança para o formulário do tipo, por isso é uma ação. Sai o `aria-pressed`; não se usa `IGRPSegmentedControl`, que a linha de [plan.md](../plan.md) propunha.
- **Formulários com react-hook-form, como no SP2.** `IGRPFormDialog` + `IGRPDialogFormFooter` envolvem o formulário que já existe. `noValidate` no `<form>` e sem `required` nativo. As mensagens vêm do schema.
- **Fora do SP3:** a árvore só de leitura `dept-list-simple-*` (usada no detalhe do utilizador, SP5) e o `breadcrumbRouteLabels` global (SP6).

## Review Focus

1. Em 375 px, abrir a árvore abre um só painel modal, e escolher um departamento fecha-o e mostra o detalhe a toda a largura. (Task 2, teste `opens one panel and closes it on select when narrow`.)
2. Em 1440 px, escolher um departamento não fecha a coluna da árvore. (Task 2, teste `keeps the tree column open on select when wide`.)
3. Na árvore, ↓ e → navegam e abrem; uma folha não tem `aria-expanded`; o nó escolhido tem `aria-selected="true"`. (Task 1, teste `moves with the arrows and marks only parents as expandable`.)
4. Eliminar um departamento com 2 subdepartamentos diz isso no diálogo antes da confirmação. (Task 4, teste `names the subdepartments that go with it`.)
5. «Criar e adicionar outro» cria, limpa o formulário, mantém o diálogo aberto e o mesmo pai. (Task 3, teste `keeps the dialog open and the parent after create and add another`.)
6. Se o pedido das aplicações disponíveis falhar, o diálogo mostra o erro com «Tentar novamente», não «Não há aplicações disponíveis». (Task 5, teste `shows the load error instead of the empty list`.)
7. Com uma pesquisa ativa, todos os ramos com resultados aparecem abertos; ao limpar, volta o estado aberto/fechado anterior. (Task 1, teste `opens matching branches while searching and restores them after`.)

---

### Task 1: Árvore com `IGRPTreeView`

Achados: T10#2, T10#8, S19 (menu ⋯ por linha). Foco de revisão do SP3: teclado na árvore.

**Files:**
- Create: `src/features/departments/dept-tree-items.ts`
- Modify: `src/features/departments/components/dept-sidebar-content.tsx`, `src/features/departments/components/dept-list-tree.tsx`, `src/features/departments/dept-dialog-state.ts`, `src/features/departments/components/dept-dialogs.tsx`
- Delete: `src/features/departments/components/dept-tree-item.tsx`, `src/features/departments/components/dept-tree-context.tsx`, `src/__tests__/departments/components/dept-tree-item.test.tsx`
- Test: `src/__tests__/departments/dept-tree-items.test.ts`, `src/__tests__/departments/departments.test.tsx`, `src/__tests__/departments/dept-dialog-state.test.ts` (`opens delete` passa a levar o `dept`)

**Interfaces:**
- Consumes: `DepartmentWithChildren`, `buildTree`, `filterTree` de `dept-tree-utils.ts`; `IGRPTreeView`, `IGRPTreeViewItem`, `IGRPRowAction` do DS.
- Produces:
  - `toTreeViewItems(nodes: DepartmentWithChildren[], actions: DeptTreeActions, t: (key: string, values?: Record<string, string>) => string): IGRPTreeViewItem[]`
  - `type DeptTreeActions = { onEdit(dept: DepartmentDTO): void; onCreateSub(parent: DepartmentDTO): void; onDelete(dept: DepartmentDTO): void }`
  - `countDepartments(depts: DepartmentDTO[]): { top: number; total: number }` — `top` conta os que não têm `parentCode` presente na lista.
  - `collectIds(nodes: DepartmentWithChildren[]): string[]` — todos os `code`, para abrir tudo durante a pesquisa.
  - `onDelete` passa a receber o `DepartmentDTO` inteiro (a Task 4 precisa dele). `DialogAction.openDelete` muda para `{ type: "openDelete"; dept: DepartmentDTO }`.

- [ ] **Step 1: Escrever os testes do mapeador** em `dept-tree-items.test.ts`:
  - `maps code, name and children` — `id` = `code`, `label` = `name` (ou `code` se o nome for vazio), filhos mapeados.
  - `gives each row edit, add subdepartment and delete` — ids `edit`, `createSub`, `delete`; `delete` com `tone: "destructive"` e rótulo a terminar em «…».
  - `shows an inactive department in its name` — `endContent` com o texto de `departments.tree.inactive` («Inativo»), que entra no nome acessível.
  - `counts top-level and total separately` — 6 de topo e 1 filho dão `{ top: 6, total: 7 }`; um filho cujo pai não está na lista conta como topo.
- [ ] **Step 2:** `pnpm vitest run src/__tests__/departments/dept-tree-items.test.ts` → FAIL (módulo não existe).
- [ ] **Step 3: Implementar** `dept-tree-items.ts` com as assinaturas acima.
- [ ] **Step 4: Escrever os testes da árvore** em `departments.test.tsx` (render de `DepartmentListTree` com 2 departamentos de topo, um deles com 1 filho):
  - `moves with the arrows and marks only parents as expandable` — `getAllByRole("treeitem")`; o pai tem `aria-expanded="false"`, a folha não tem o atributo; foco no 1.º item, `{ArrowRight}` abre, `{ArrowDown}` vai para o filho, `{Enter}` deixa-o com `aria-selected="true"`.
  - `opens matching branches while searching and restores them after` — escrever o nome do filho mostra-o; limpar a pesquisa volta a esconder o filho se o pai estava fechado.
  - `summarises top-level and total counts` — o resumo diz «2 departamentos (3 com subdepartamentos)».
- [ ] **Step 5:** correr → FAIL.
- [ ] **Step 6: Trocar a árvore.** Em `dept-sidebar-content.tsx`, `filtered.map(DepartmentTreeItem)` passa a `<IGRPTreeView aria-labelledby={<id do h2>} items={toTreeViewItems(...)} expandedIds={searching ? collectIds(filtered) : expanded} onExpandedChange={setExpanded} selectedId={selectedCode} onSelect={(item) => select(item.id)} emptyState={…} />`. `expanded` passa de `Set` para `string[]`. O resumo usa `countDepartments`: chave `departments.sidebar.summaryNested` = `"{top, plural, =0 {Nenhum departamento} =1 {# departamento} other {# departamentos}} ({total} com subdepartamentos)"`, só quando `total > top`; senão a chave `summary` que já existe. Apagar `dept-tree-item.tsx`, `dept-tree-context.tsx`, o seu teste e as chaves que ficarem sem leitor.
- [ ] **Step 7:** correr os 2 ficheiros de teste → PASS. Depois `pnpm typecheck`, `pnpm check:ui`, `pnpm lint:i18n`, `pnpm test`.
- [ ] **Step 8: Commit** `feat(departments): one keyboard tree from the design system (T10#2, T10#8)`.

### Task 2: Painel da árvore e página (`IGRPResponsivePanel`)

Achados: O1#1, O1#2, T10#1, T10#6, T10#7, T10#9, S3, S8, S25, S27.

**Files:**
- Create: `src/features/departments/use-is-wide.ts`
- Modify: `src/features/departments/components/dept-sidebar.tsx`, `dept-list-tree.tsx`, `dept-detail.tsx`, `src/app/(igrp)/(home)/settings/departments/loading.tsx`, `src/lib/page-header.ts`, `src/i18n/messages/{pt,en,fr}.json`
- Delete: `src/features/departments/components/dept-tree-skeleton.tsx` (se ficar sem leitor)
- Test: `src/__tests__/departments/departments.test.tsx`, `src/__tests__/departments/use-is-wide.test.ts`

**Interfaces:**
- Consumes: Task 1 (`DepartmentSidebarContent` com `IGRPTreeView`).
- Produces: `useIsWide(): boolean` (`true` a partir de 1024 px; `false` no servidor).

- [ ] **Step 1: Testes** (simular a largura com o `matchMedia` de `src/test-setup.ts`; se ele devolver sempre `false`, dar-lhe um valor por teste):
  - `use-is-wide.test.ts`: `is false on the server snapshot`; `follows a change of the (min-width: 1024px) query`.
  - `departments.test.tsx`:
    - `opens one panel and closes it on select when narrow` — largura estreita; clicar «Departamentos» deixa 1 só `dialog`; o botão tem `aria-expanded="true"`; escolher um item fecha o `dialog`.
    - `keeps the tree column open on select when wide` — largura larga; a árvore está visível sem clicar; escolher um item não a esconde.
    - `changes the tab without a server round trip` — clicar o separador «Permissões» mostra o painel dele; `router.replace` não é chamado.
    - `shows the empty state of the board` — sem departamentos: título «Ainda não há departamentos», texto «Os departamentos agrupam perfis e permissões. Crie o primeiro para começar.», botão «Novo departamento».
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: `useIsWide`** com `useSyncExternalStore` e `matchMedia("(min-width: 1024px)")`.
- [ ] **Step 4: Painel.** `dept-sidebar.tsx` passa a: um `Button` (DS) com `id` estável (`useId`), ícone e texto «Departamentos», visível em todas as larguras; e um só `IGRPResponsivePanel side="left" breakpoint="lg" trigger={id} title={t("sidebar.title")} open={…} onOpenChange={…}` com `DepartmentSidebarContent` dentro. Saem `Drawer`, `Sheet`, o `<aside>` e o `h2` do conteúdo (o painel já dá o título). O estado `wideOpen`/`narrowOpen` fica em `dept-list-tree.tsx` (ver «Decisões»).
- [ ] **Step 5: Layout.** O contentor da página é `flex flex-col lg:flex-row`; o botão fica numa linha acima do detalhe, a toda a largura, abaixo de lg (T10#1).
- [ ] **Step 6: Separadores.** Em `dept-detail.tsx`, o separador ativo é estado local iniciado de `?tab=`; mudar faz `window.history.replaceState(null, "", <url com ?tab=>)`.
- [ ] **Step 7: Cabeçalho (T10#6, S27).** Em `src/lib/page-header.ts`: `[&_h1]:truncate` passa a `[&_h1]:break-words`, e sai `backButtonAriaLabel: "Voltar"` (o DS já traduz). Afeta todas as páginas de definições: confirmar que nenhum teste fixa «Voltar» em EN/FR.
- [ ] **Step 8: Textos (T10#7, T10#9).** `departments.sidebar.title`: «Departamentos»; `departments.empty.sidebarEmpty`: título «Ainda não há departamentos», texto «Os departamentos agrupam perfis e permissões. Crie o primeiro para começar.»; `departments.actions.newDepartment`: «Novo departamento»; `roles.list.subtitle`: «Perfis deste departamento e as permissões de cada um.»; `permissions.list.subtitle`: «Permissões que os perfis deste departamento podem usar.»; `departments.menus.subtitle`: «Que perfis veem cada menu das aplicações do departamento.» Em EN e FR, traduzir o mesmo sentido. Sai `sidebar.openList` e `sidebar.listTitle` se ficarem sem leitor.
- [ ] **Step 9: Carregamento (S8).** `loading.tsx` e o estado de carregamento da árvore usam o DS: `IGRPTreeView loading loadingLabel=…` dentro do painel, ou `IGRPLoadingState`, ambos com `role="status"`. Teste: `announces loading to screen readers` — com `isLoading`, existe um `status` com texto.
- [ ] **Step 10:** correr os testes → PASS; gates; `pnpm test`.
- [ ] **Step 11: Commit** `feat(departments): one responsive tree panel and a stacked page below lg (O1#1, O1#2, T10#1)`.

### Task 3: Diálogo de departamento (`IGRPFormDialog`)

Achados: M02#1, M02#2, S11, S21, S22, S24.

**Files:**
- Modify: `src/features/departments/components/dept-form-dialog.tsx`, `src/features/departments/dept-schemas.ts`, `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/departments/components/dept-form-dialog.test.tsx`, `src/__tests__/departments/dept-form-dialog-toast.test.tsx`

**Interfaces:**
- Consumes: `IGRPFormDialog`, `IGRPDialogFormFooter` do DS; `useCreateDepartment`, `useUpdateDepartment`.
- Produces: a prop `parentDeptId` passa a chamar-se `parent: DepartmentDTO | null` (o nome antigo mentia). Atualizar `dept-dialogs.tsx`.

- [ ] **Step 1: Testes:**
  - `shows schema messages instead of the browser balloon` — o `<form>` tem `noValidate`; os campos não têm `required`; enviar vazio mostra «Indique o nome do departamento.» e «Indique o código, p. ex. DEPT_FINANCAS.»
  - `titles the dialog for each case` — criar: «Novo departamento»; subdepartamento de «Finanças»: «Novo subdepartamento de Finanças»; editar: «Editar departamento». A descrição é «Os departamentos agrupam perfis, permissões e menus.»
  - `keeps the dialog open and the parent after create and add another` — clicar «Criar e adicionar outro» com dados válidos chama `createDepartment` 1 vez, limpa nome e código, o diálogo continua aberto e o título ainda diz «Novo subdepartamento de Finanças».
  - `asks before closing with unsaved changes` — escrever um nome e carregar Escape mostra «Sair sem guardar?».
  - Manter `shows the required error on blur, not while typing` e o teste de toasts (ids `departments.create` / `departments.update`).
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implementar.** `IGRPFormDialog size="md" dirtyGuard dirty={form.formState.isDirty}` com `footer={<IGRPDialogFormFooter form={formId} submitLabel={…} pending={…} onSubmitAndAddAnother={create ? () => { addAnother.current = true } : undefined} submitAndAddAnotherLabel="Criar e adicionar outro" />}`. O submit lê `addAnother.current`, e depois repõe-no a `false`; se for `true`, faz `form.reset()` e não fecha. `submitLabel`: «Criar departamento» a criar, «Guardar alterações» a editar. Placeholders «Ex.: Finanças» e «Ex.: DEPT_FINANCAS». Sai o `after:content-["*"]` (o rótulo do DS marca o obrigatório) e o `ring-primary/30`. Mensagens do schema no estilo «Indique …» (S11).
- [ ] **Step 4:** correr → PASS; gates; `pnpm test`.
- [ ] **Step 5: Commit** `feat(departments): department form dialog from the design system, with create and add another (M02#1, M02#2)`.

### Task 4: Eliminar departamento nomeia a subárvore

Achados: M03 (foco de revisão «eliminar departamento com subdepartamentos»).

**Files:**
- Modify: `src/features/departments/components/dept-delete-dialog.tsx`, `dept-dialog-state.ts`, `dept-dialogs.tsx`, `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/departments/dept-delete-dialog.test.tsx` (novo), `src/__tests__/departments/dept-tree-utils.test.ts`

**Interfaces:**
- Consumes: Task 1 (`openDelete` com `dept: DepartmentDTO`); a lista plana de `useDepartments`.
- Produces: `countDescendants(code: string, depts: DepartmentDTO[]): number` em `dept-tree-utils.ts`.

- [ ] **Step 1: Testes:**
  - `dept-tree-utils.test.ts`: `counts every level below a department` — A › B › C e A › D dão 3 para A, 1 para B, 0 para C; um ciclo não entra em ciclo infinito.
  - `dept-delete-dialog.test.tsx`:
    - `names the subdepartments that go with it` — com 2 descendentes, o diálogo diz «Também elimina 2 subdepartamentos e os perfis deles.»
    - `says nothing about subdepartments for a leaf` — sem descendentes, essa frase não aparece.
    - `still asks for the code` — o botão de eliminar só fica ativo depois de escrever o código.
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implementar.** `countDescendants` com um conjunto de visitados. O diálogo recebe `dept` e `descendants: number`. Texto (`departments.delete.cascade`): `"{count, plural, =0 {} =1 {Também elimina 1 subdepartamento e os perfis dele.} other {Também elimina # subdepartamentos e os perfis deles.}}"`. A descrição atual mantém-se e acrescenta: «Os utilizadores destes departamentos perdem a sessão.» (a API termina as sessões).
- [ ] **Step 4:** correr → PASS; gates; `pnpm test`.
- [ ] **Step 5: Commit** `feat(departments): the delete dialog names the subdepartments the API deletes with it`.

### Task 5: Aplicações e menus do departamento (`IGRPAssignmentList`)

Achados: M04#1, M04#2, M04#3, M04#8, M05#1, M05#4, S12, S13, S18, S24.

**Files:**
- Modify: `src/features/departments/components/modal/manage-apps-modal.tsx`, `modal/manage-menus-modal.tsx`, `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/departments/manage-apps-modal.test.tsx` (novo), `src/__tests__/departments/manage-menus-modal.test.tsx` (novo)

**Interfaces:**
- Consumes: `IGRPFormDialog`, `IGRPAssignmentList` (`mode="batch"`), `IGRPInlineError` do DS; `useDepartmentAvailableApps`, `useApplications`, `useAddApplicationsToDepartment`, `useRemoveApplicationsFromDepartment`, `useDepartmentAvailableMenus`, `useDepartmentMenus` e os hooks de adicionar e remover menus de `use-departments.ts`.
- Produces: as props de `ManageAppsModal` e `ManageMenusModal` não mudam.

- [ ] **Step 1: Testes** (apps; os de menus repetem o mesmo padrão com «menus»):
  - `shows the load error instead of the empty list` — o hook devolve `isError`; aparece `IGRPInlineError` com «Tentar novamente», que chama `refetch`; não aparece «Não há aplicações disponíveis».
  - `saves added and removed apps in one go` — marcar 1 e desmarcar 1, Guardar: chama adicionar com `[código novo]` e remover com `[código antigo]`.
  - `names the app type in plain words` — um item `INTERNAL` mostra «Interna»; `SYSTEM` mostra «Sistema».
  - `hides the count while loading` (menus) — com `isLoading`, não aparece «0 de 0».
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implementar.** Cada modal passa a `IGRPFormDialog size="lg"` sem `footer`, com o seletor que já existe (aplicação, no de menus) e depois `IGRPInlineError` (se `isError` em qualquer dos 2 hooks) ou `IGRPAssignmentList mode="batch" label=… items=… loading=… onSave=…`. `onSave` separa as mudanças em adicionar e remover, chama as 2 mutações e rejeita se alguma falhar (a lista mantém as mudanças pendentes). Sai a pesquisa feita à mão, o `Switch`, o `Badge`, os `text-[10px]`, os `max-h-[..vh]` e o botão `bg-destructive`. As chaves que ficarem sem leitor saem.
- [ ] **Step 4:** correr → PASS; gates; `pnpm test`.
- [ ] **Step 5: Commit** `feat(departments): apps and menus of a department in the design system assignment list (M04, M05)`.

### Task 6: Diálogos de menu

Achados: M06#1, M06#2, M06#3, M07#1, S10, S20, S22.

**Files:**
- Modify: `src/features/menus/components/menu-form-dialog.tsx`, `menu-type-selector.tsx`, `menu-delete-dialog.tsx`, o `menu-icon-picker` (só o texto da pesquisa), `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/menus/components/menu-form-dialog.test.tsx`, `menu-delete-dialog.test.tsx`

**Interfaces:**
- Consumes: `IGRPFormDialog`, `IGRPDialogFormFooter`, `IGRPAlertDialog` (`confirmText`) do DS.
- Produces: as props públicas dos 2 diálogos não mudam.

- [ ] **Step 1: Testes:**
  - `menu-form-dialog`: `treats the type buttons as actions` — os botões Grupo, Pasta e Página não têm `aria-pressed`; `uses PT-PT terms` — aparecem «Abrir num novo separador», «Grupo (opcional)», «Nenhum (nível principal)», «Tipo de página»; `labels the edit submit «Guardar alterações»`.
  - `menu-delete-dialog`: `confirms with the design system dialog` — `alertdialog` com o código a escrever; `toasts in sentence case` — sucesso «Menu eliminado» com «{name} já não aparece na navegação.»; erro «Não foi possível eliminar o menu».
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implementar.** Formulário em `IGRPFormDialog size="md"` + `IGRPDialogFormFooter`; `noValidate`. Eliminar em `IGRPAlertDialog variant="destructive" confirmText={menu.code}`, como `dept-delete-dialog.tsx`. Textos de M06#1, M06#3 e M07#1 exatamente como no achado: «Abrir num novo separador», «Ver menu», «URL relativo» / «URL externo», «Grupo (opcional)», «Nenhum (nível principal)», «Tipo de página», «Página interna» / «Página externa»; placeholder «Ex.: Relatórios»; toasts «Menu atualizado» / «Menu criado» sem descrição; erro «Não foi possível guardar o menu» · «Tente novamente.». Pesquisa de ícones: «Pesquisar ícone…» (S10).
- [ ] **Step 4:** correr → PASS; gates; `pnpm test`.
- [ ] **Step 5: Commit** `feat(menus): menu dialogs from the design system, PT-PT terms (M06, M07)`.

### Task 7: Catálogo de textos da página

Achados: T10#3, T10#5, S14 (no namespace `departments`).

**Files:**
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/departments/error.test.tsx`, um teste novo `src/__tests__/departments/copy.test.ts`

- [ ] **Step 1: Testes:**
  - `error.test.tsx`: o título passa a «Não foi possível carregar os departamentos.» e o texto a «Não foi possível obter a lista. Tente novamente. Se o problema continuar, contacte o suporte.»
  - `copy.test.ts`: `uses no English acronym for an empty description` — nenhum `noDescription` em `pt.json` vale «N/A»; `ends the empty table without an exclamation` — `common.dataTable.empty` = «Sem resultados.»; `has no Title Case in departments` — nenhum valor de `departments.*` em `pt.json` tem 2 palavras seguidas com maiúscula, exceto nomes próprios e siglas (lista explícita no teste).
- [ ] **Step 2:** correr → FAIL.
- [ ] **Step 3: Implementar.** Os 3 `noDescription` com «N/A» passam a «Sem descrição»; `common.dataTable.empty` a «Sem resultados.»; erro como acima; títulos e botões de `departments.*` em sentence case. EN e FR com o mesmo sentido.
- [ ] **Step 4:** correr → PASS; gates; `pnpm test`.
- [ ] **Step 5: Commit** `fix(departments): PT-PT copy for errors, empty descriptions and titles (T10#3, T10#5)`.
