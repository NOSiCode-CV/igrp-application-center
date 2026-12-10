# SP6 · Entrada e definições — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a entrada (T01), o início (T03), o perfil (T04), o hub de definições (T05), as aplicações (T06, T07, M01), os recursos do departamento (M11) e a auditoria (T18) seguem os boards e os componentes do DS v3, com o breadcrumb em português (S1).

**Architecture:** primeiro o que é transversal: os 2 restos do SP5, o breadcrumb e as mensagens de erro das páginas. Depois um ecrã por tarefa, pela ordem em que o utilizador os encontra: entrada, início, perfil, hub, aplicações (formulário, lista, detalhe, menus), recursos do departamento e auditoria. As ações em `src/actions/*.ts` não mudam, salvo onde a tarefa o diz.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, react-hook-form + Zod v4, next-intl 4, TanStack Query 5, Vitest 5 + Testing Library, dnd-kit, `@igrp/igrp-framework-react-design-system` `0.3.0-next.1`, `@igrp/framework-next-ui` `0.3.0-next.4`.

**Spec:** [requirements.md](../requirements.md) §7 «SP6» e D6; linhas T01, T03–T07, M01, M11, T18 e M27–M28 em [plan.md](../plan.md) §1 (linhas 39–46), §2 (`back-button`, `report-pager`, `sortable-header`), §3 (FilterPanel) e §4 (T18#1); critérios em [validation.md](../validation.md) «SP2 a SP6»; achados T01#1–T01#4, T03#1–T03#5, T04#1–T04#4, T05#1–T05#4, T06#1, T06#2, T06#8, T07#1, T07#2, T07#9, T18#1–T18#4, M01#1, M11#3, M28#1 e M28#2 em `design/briefing/problemas.md` (raiz do workspace, linhas 1887–2030), e os sistémicos S1, S2, S3, S5, S8, S9, S10, S11, S12, S13, S16, S18, S19, S23, S25 e S27 (linhas 1422–1504). Boards: canvas «Application Center v3», ficheiros `project/T01Login.dc.html`, `T03Inicio.dc.html`, `T04Perfil.dc.html` (T04, T05), `T06Aplicacoes.dc.html` (T06, T07), `M01Aplicacao.dc.html` (M01, M11), `T18Auditoria.dc.html` e `M27Confirmar.dc.html` (M27, M28).

**Ramo:** `refactor/app-center-v3-sp6-entrada`, cortado de `refactor/app-center-v3` em 4cd43ea (D7). Já existe.

## Global Constraints

- Pacotes: `@igrp/*` em `0.3.0-next.*` (tag `next`); Next.js `16.4.6`; React `19.3.1`; Node `>=24.22.2`; `pnpm` `12.15.0`. O DS fica em `0.3.0-next.1` até ao fim do SP6.
- UI só de `@igrp/igrp-framework-react-design-system`: Horizon (`IGRP*`) primeiro, primitiva só se não houver Horizon. Tokens só de `/tokens`. Nunca `npx shadcn add`.
- Sem wrapper nem cópia local de um componente do DS (R29). Um contorno temporário leva `// shortcut: <limite>, <quando mudar>`.
- Regras de design: `.interface-design/system.md` R01–R48; voz PT-PT (R32): sentence case, «Guardar», nunca «Salvar», sem «Você», «ligação» e não «link»/«URL», «Pesquisar» e não «Procurar», «Definições» e não «Configurações». Carregamentos no gerúndio PT-PT com reticências «…» (U+2026). Marca escrita «iGRP».
- Texto do utilizador em `src/i18n/messages/pt.json`. `en.json` e `fr.json` têm exatamente as mesmas chaves, com o mesmo sentido; em francês, apóstrofo tipográfico «’» nas frases novas. As mensagens com plural incluem `=0`. Uma chave que fica sem leitor sai dos 3 catálogos na mesma tarefa.
- Confirmações: `IGRPAlertDialog`. A ação devolve uma Promise e, se falhar, mostra o erro do servidor num toast com `id` fixo (`serverError(...)`) e lança o erro: o diálogo fica aberto (R20). Enquanto a ação corre, o botão mostra o texto do DS «A carregar…» (limite do DS registado no SP5): não há texto de espera da app.
- Validação no estilo dos clientes OAuth (S11): «Indique o nome.», «Indique o código.», «Use apenas maiúsculas, números e _ (ex.: RH_PESSOAL).».
- Foco: `focus-visible:focus-ring`; texto de ligação: `text-link`; o `check:ui` bloqueia `ring-ring`, `ring-primary/*`, `text-primary` em texto, `space-x/y-*`, `text-[10px]` e cores literais.
- Formatação: Biome. Não corras `pnpm lint` (altera `docs/`); usa `npx biome check --write <ficheiros>`. O CI corre `biome ci .`.
- O modo de pré-visualização (`IGRP_PREVIEW_MODE=true`, `AUTH_PROVIDER=none`) não deve partir mais do que já parte hoje. O `callbackUrl` continua sanitizado. O fluxo de entrada continua a ser o redirecionamento para o fornecedor de identidade.
- Quando o board contraria o DS, manda o DS, e a diferença fica na mensagem do commit.
- `pnpm test` fica 100 % verde no fim de cada tarefa.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Comandos

- Um ficheiro de teste: `pnpm vitest run <caminho>`.
- Gates: `pnpm typecheck`, `pnpm check:ui`, `pnpm lint:i18n`, `pnpm exec biome ci .`, `pnpm test`. A suite completa demora entre 5 e 13 minutos: corre-a uma vez no fim de cada tarefa e guarda a linha de resumo num ficheiro.

## Decisões deste plano

- **M27 e M28 já estão feitos.** `src/components/dialog-delete.tsx` e `confirmation-modal` saíram no commit b1c7819 e não têm chamadores; todas as eliminações usam `IGRPAlertDialog` (eliminar a aplicação com `confirmText`). O «A eliminar…» do M27 é o «A carregar…» do DS. Não há tarefa.
- **A entrada continua a ser o redirecionamento para o fornecedor de identidade (T01).** O board desenha um formulário de utilizador e palavra-passe, código de verificação e conta bloqueada; esses ecrãs são do fornecedor de identidade, não da app. `IGRPSignInForm` não serve. Ficam `IGRPAuthForm` e `IGRPAuthCarousel` da next-ui, com os textos do board. A imagem real do carrossel (T01#1) precisa de um recurso de design que não existe: a imagem atual mantém-se e o pedido fica no relatório.
- **Breadcrumb pelo cabeçalho (S1).** `IGRPLayoutHeader` recebe `breadcrumbRouteLabels` traduzidos de um namespace novo `breadcrumbs`. Nos detalhes com segmento dinâmico (`applications/[code]`, `users/[id]`), o último nível mostra o nome da entidade com `IGRPPageBreadcrumbs`, como já fazem as contas.
- **Só mensagens de erro públicas (T03#2, T04#2).** `useErrorMessage` mostra a mensagem de um `AppError` ou o `detail` de uma ProblemDetail; qualquer outro `Error` dá o texto genérico. A referência (`digest`) aparece no texto do erro.
- **O hub fica com cartões próprios (T05).** `IGRPSettingsPage` e `IGRPSettingsCard` são para secções com «Guardar», não para um lançador. `settings-card.tsx` fica, com os textos do board. Com a personalização desligada, o cartão «Personalização» não aparece (sai «Em breve»).
- **O detalhe da aplicação passa a `IGRPDetailPage` com 2 separadores (T07).** «Detalhes» (os factos de hoje) e «Menus» (com contagem), em `?tab=details` (por omissão) e `?tab=menus`. O separador muda logo e o URL acompanha sem bloquear (S3). Sai `src/components/back-button.tsx` (único chamador).
- **Os menus continuam no dnd-kit (T07).** `IGRPSortableList` é uma lista plana e os menus são uma árvore (um menu pode mudar de pai). Ficam o dnd-kit e o «Mover para cima» / «Mover para baixo» que já existem no ⋯; muda a pega, os anúncios em PT e a região de estado.
- **A auditoria mantém a paginação e a ordenação no servidor (T18).** A paginação do `IGRPDataTable` é do lado do cliente; `report-pager.tsx` e `sortable-header.tsx` ficam. Os separadores passam a `IGRPTabs` (S2). O painel de filtros começa fechado: o valor por omissão do cookie `audit-query-panel-open` passa a fechado.
- **Ações da auditoria em PT (T18#1).** O valor de `action` normaliza-se (maiúsculas, espaços e hífenes para `_`) e procura-se em `audit.event.*`: `TOKEN_ISSUED` «Token emitido», `SESSION_CREATED` «Sessão iniciada», `ACCESS_DENIED` «Acesso negado», `SESSION_EXPIRED` «Sessão expirada», `SESSION_TERMINATED` «Sessão terminada». Sem correspondência, mostra o valor cru em `font-mono`. O utilizador `anonymousUser` ou `ANONYMOUS` mostra «Anónimo». Se o cliente TS der outros nomes de ação, a tarefa usa-os e regista os nomes na mensagem do commit.
- **Fora do SP6:** T02 (não há board); H01 (pesquisa do cabeçalho: proposta da next-ui por decidir); o teste de fumo do build (T03#1: muda o CI, precisa do sim do developer); os pares de cor `-subtle` e `app-tile` (T03#5: pedido ao DS); a página de personalização (T19, SP-Marca); a aba «Auditoria» do detalhe do utilizador.

## Review Focus

1. Uma ação de auditoria desconhecida aparece crua em `font-mono`, nunca vazia; «anonymousUser» aparece «Anónimo». (Task 12, teste `unknown actions show raw in mono`.)
2. A tecla «/» só leva o foco à pesquisa quando ninguém está a escrever: num campo, num menu ou num diálogo não faz nada. (Task 4, teste `slash does not steal typing`.)
3. Um erro qualquer nunca mostra a mensagem técnica: nem «timeZone is not defined» em desenvolvimento. (Task 2, teste `a plain Error shows the generic text`.)
4. «Mover para cima» no primeiro menu e «Mover para baixo» no último estão desativados; mover grava e anuncia a nova posição. (Task 10, teste `move up and down announce the new position`.)
5. Uma falha no perfil mostra o título do perfil, não o da área de trabalho. (Task 2, teste `the profile has its own error page`.)
6. Com a personalização desligada, o hub não mostra o cartão «Personalização». (Task 6, teste `hides the customization card when branding is off`.)
7. O breadcrumb do detalhe da aplicação mostra o nome, nunca o código. (Task 9, teste `breadcrumb shows the application name`.)

---

## Tasks

### Task 1: Restos do SP5 e breadcrumb em PT (S1)

**Files:**
- Modify: `src/app/(igrp)/layout.tsx` (`breadcrumbRouteLabels` no `IGRPLayoutHeader`)
- Modify: `src/app/(igrp)/(home)/settings/users/[id]/page.tsx` ou `src/features/users/components/user-detail-view.tsx` (último nível com o nome)
- Modify: `src/i18n/messages/{pt,en,fr}.json` (namespace `breadcrumbs`; sai `users.list.toasts.tryAgain`)
- Test: novo `src/__tests__/app/breadcrumb-labels.test.tsx`; `src/__tests__/service-accounts/components/service-account-permissions-section.test.tsx` (novo ou existente)

**Interfaces:**
- Produces: `getBreadcrumbRouteLabels(): Promise<Record<string, string>>` em `src/lib/breadcrumbs.ts` (servidor, `getTranslations("breadcrumbs")`), com as chaves `settings`, `applications`, `users`, `departments`, `accounts`, `clients`, `services`, `new`, `audit`, `customization`, `profile`. A Task 9 usa `IGRPPageBreadcrumbs` no detalhe da aplicação.

- [ ] **Step 1: Testes.** `route labels are Portuguese` — `getBreadcrumbRouteLabels()` devolve `/settings` «Definições», `/settings/applications` «Aplicações», `/settings/users` «Utilizadores», `/settings/departments` «Departamentos», `/settings/accounts` «Clientes OAuth e contas de serviço», `/settings/accounts/clients` «Clientes OAuth», `/settings/accounts/services` «Contas de serviço», `/settings/audit` «Auditoria», `/settings/customization` «Personalização», `/profile` «Perfil»; `user detail breadcrumb shows the name`; `a refused permissions save keeps the dialog open` (secção de permissões da conta de serviço: toast com `id` fixo e diálogo aberto).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** Passar o mapa ao `IGRPLayoutHeader`. `/new` dos clientes e das contas: «Novo». Alinhar `accounts.*.breadcrumbAccounts` ao mesmo nome. Apagar `users.list.toasts.tryAgain` dos 3 catálogos.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(app): breadcrumb in Portuguese; close SP5 leftovers (S1)`.

### Task 2: Erros das páginas (T03#2, T04#1, T04#2)

**Files:**
- Modify: `src/i18n/server-error.ts` (`useErrorMessage`), `src/app/(igrp)/(home)/error.tsx`
- Create: `src/app/(igrp)/(home)/profile/error.tsx`
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/errors/error-boundaries-i18n.test.tsx`, novo `src/__tests__/errors/use-error-message.test.tsx`

- [ ] **Step 1: Testes.** `a plain Error shows the generic text` — `new Error("timeZone is not defined")` dá «Ocorreu um erro. Tente novamente.» em desenvolvimento e em produção; `an AppError keeps its public message`; `a ProblemDetail shows its detail`; `the workspace error names the page` — título «Não foi possível carregar a página inicial.», descrição «Tente novamente. Se o problema continuar, contacte o suporte e indique a referência {digest}.», botão «Tentar novamente»; `the profile has its own error page` — título «Não foi possível carregar o seu perfil.», a mesma descrição, «Tentar novamente» e ligação «Voltar ao início».
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** `profile/error.tsx` segue `(home)/error.tsx` (`StatusAwareError`). Sem `digest`, a descrição fica sem a referência (chave própria). Os outros `error.tsx` que usam `useErrorMessage` herdam a regra; confirma os seus testes.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `fix(errors): show only public error messages; profile error page (T03#2, T04#1)`.

### Task 3: Entrada (T01)

**Files:**
- Modify: `src/app/(auth)/login/page.tsx`, `src/config/login.ts`, `src/config/site.ts` (nome «iGRP»)
- Modify: `src/i18n/messages/{pt,en,fr}.json` (`login.*`, `app.title`)
- Test: `src/__tests__/app/login-page.test.tsx`

- [ ] **Step 1: Testes.** `login shows the board copy` — título «Bem-vindo ao Centro de Aplicações», descrição «Inicie sessão com a sua conta institucional para abrir as suas aplicações.»; carrossel com `regionLabel` «Sobre o Centro de Aplicações» e 3 diapositivos: «Todas as aplicações num só lugar» · «Abra as aplicações a que tem acesso a partir de uma única página.»; «Acesso controlado» · «Cada pessoa vê apenas o que o seu perfil e departamento permitem.»; «Gestão centralizada» · «Utilizadores, perfis e aplicações geridos a partir das mesmas definições.»; rodapé «Desenvolvido por iGRP na NOSi»; `<title>` «Iniciar sessão» (com o template «%s · …» do layout raiz); `app.title` «iGRP | Centro de Aplicações».
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** Textos de `IGRPLoginTexts`: `copyright` «Desenvolvido por», `igrpLabel` «iGRP», `footerJoin` «na», `nosiLabel` «NOSi». Rótulos do carrossel (`goToSlideLabel`, `pauseLabel`, `playLabel`) traduzidos («Diapositivo {n} de {total}», «Pausar», «Retomar»), se a next-ui os aceitar. A imagem dos diapositivos não muda (ver Decisões).
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(login): board copy and one brand spelling (T01)`.

### Task 4: Início (T03)

**Files:**
- Modify: `src/features/workspace/components/home-apps/app-catalog.tsx`, `home-apps-tab.tsx`
- Modify: `src/styles/app-center.css` (sai `.animate-fade-in` e o seu bloco de movimento reduzido se ficarem sem efeito; comentário do `--ring`)
- Modify: `src/i18n/messages/{pt,en,fr}.json` (`workspace.*`)
- Test: `src/__tests__/workspace/app-catalog-states.test.tsx`

- [ ] **Step 1: Testes.** `search has a visible label and the slash hint` — rótulo «Pesquisar aplicações», placeholder «Pesquisar aplicações…», `aria-keyshortcuts="/"`; `slash focuses the search from the catalog`; `slash does not steal typing` — «/» num campo, num `role=menu` ou num diálogo não move o foco; `filters are labelled` — «Tipo» (Todas, Interna, Externa, Sistema) e «Ordenar por»; `type filter narrows the cards`; `favorites empty state` — «Marque uma aplicação com a estrela para a encontrar aqui.»; cabeçalho «Início» · «As aplicações a que tem acesso.».
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** O atalho regista-se no contentor do catálogo (`onKeyDown`), não em `window` (T03#3). A dica «/» vai no `startAdornment`/`submit` do `IGRPInputSearch` como `<kbd>`, se o DS o aceitar; senão ao lado do campo. Os combobox recebem `label` com `labelClassName="sr-only"` só se o board não os mostrar; o board mostra-os, por isso rótulo visível. As classes `animate-fadeIn`/`animate-fade-in` não têm keyframes: saem de `app-catalog.tsx`, `role-tree-list.tsx` e `user-profile.tsx`.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(workspace): catalog search, labelled filters and scoped shortcut (T03)`.

### Task 5: Perfil (T04)

**Files:**
- Modify: `src/features/users/components/user-profile.tsx`, `user-profile-header.tsx`, `user-profile-editable-name.tsx`, `user-profile-tabs.tsx`
- Delete se ficarem sem uso: `user-profile-status-button.tsx`, `user-profile-status-dialog.tsx` e os seus testes
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/users/components/user-profile-*.test.tsx`

- [ ] **Step 1: Testes.** `the name field is labelled` — em edição, o campo tem nome acessível «Nome»; `editing shows cancel and save` — «Cancelar» e «Guardar perfil»; `tabs change at once and keep the URL` — `nav` «Secções do perfil», o separador muda antes de o URL mudar (S3); `the pencil wraps on small screens` — o contentor do nome tem `min-w-0` e `flex-wrap`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** Referência: o detalhe do utilizador do SP5 (`src/features/users/components/user-detail-view.tsx`, `IGRPDetailPage` com `editableTitle`). Se o `editableTitle` do DS servir, usa-o e a diferença de texto («nome» em minúsculas, botões do DS) fica no commit; senão mantém o editor e dá-lhe `aria-label`. Os 4 separadores de hoje ficam. O botão de estado nunca aparece no próprio perfil (`isSelf`): sai com o seu diálogo.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(profile): labelled name edit, instant tabs (T04)`.

### Task 6: Hub de definições (T05)

**Files:**
- Modify: `src/app/(igrp)/(home)/settings/page.tsx`, `src/features/settings/components/settings-card.tsx`
- Modify: o título da área das contas (`accounts.layout.*`)
- Modify: `src/i18n/messages/{pt,en,fr}.json` (`settings.*`, `accounts.layout.*`)
- Test: `src/__tests__/settings/settings-page.test.tsx`, `src/__tests__/settings/components/settings-card.test.tsx`

- [ ] **Step 1: Testes.** `hub shows the board titles` — `h1` «Definições», «Escolha o que quer gerir.», cartões «Aplicações» · «Registe aplicações e organize os menus.»; «Utilizadores» · «Convites, contas e acessos.»; «Departamentos» · «Estrutura, perfis e permissões.»; «Clientes OAuth e contas de serviço» · «Aplicações e sistemas que acedem às APIs do iGRP.»; «Auditoria» · «Entradas, tokens e acessos negados.»; «Personalização» · «Cores e logótipos da plataforma.»; `hides the customization card when branding is off`; `<title>` «Definições»; o título da área das contas é «Clientes OAuth e contas de serviço».
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** Cabeçalho com `IGRPPageHeader` e um só `h1` (S25). Sai `settings.comingSoon` e o estado `inativo` do cartão. `settings.loadError` «Não foi possível carregar as definições.».
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(settings): hub titles and hidden customization card (T05)`.

### Task 7: Formulário da aplicação (M01)

**Files:**
- Modify: `src/features/applications/components/application-form-dialog.tsx`, `app-form.tsx`, `src/features/applications/app-schemas.ts`
- Modify: `src/i18n/messages/{pt,en,fr}.json` (`applications.dialog.*`, `applications.form.*`)
- Test: `src/__tests__/applications/app-form.test.tsx`, `app-schemas-messages.test.ts`

**Interfaces:**
- Produces: `ApplicationFormDialog` com as mesmas props de hoje; as Tasks 8 e 9 continuam a abri-lo.

- [ ] **Step 1: Testes.** `new application dialog` — título «Nova aplicação», descrição «Os utilizadores abrem a aplicação a partir da página inicial. O código não pode ser alterado depois.», «Nome» e «Código» com `aria-required`, código com placeholder «Ex.: APP_CENTER» e erro «Use apenas maiúsculas, números e _ (ex.: RH_PESSOAL).», «Tipo» com «Interna» e «Externa», botões «Cancelar» (sem ícone) e «Criar aplicação»; `edit application dialog` — «Editar aplicação», descrição «Os utilizadores abrem a aplicação a partir da página inicial.», código só de leitura com «O código não muda depois de criado.», «Guardar alterações»; `slug help` — «Caminho da aplicação neste portal, p. ex. /apps/relatorios.»; `a refused save keeps the dialog open`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** `IGRPFormDialog size="md"` + `IGRPDialogFormFooter` (referência: `src/features/roles/components/role-form-dialog.tsx`). «Tipo» com `IGRPSegmentedControl` se servir como campo de formulário com nome acessível; senão fica o `IGRPCombobox` e a diferença vai no commit. Mensagens no estilo S11.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(applications): application form on IGRPFormDialog (M01)`.

### Task 8: Lista de aplicações (T06)

**Files:**
- Modify: `src/features/applications/components/app-card.tsx`, `app-list.tsx`
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: `src/__tests__/applications/app-card.test.tsx`, `applications-grid.test.tsx`

- [ ] **Step 1: Testes.** `card title links to the detail` — o nome é uma ligação para `/settings/applications/{code}`, também na aplicação de sistema; `long names keep a tooltip` — o nome e o código têm `title` com o texto completo; `type labels are feminine` — «Interna», «Externa», «Sistema»; cabeçalho «Aplicações» · «Registe as aplicações e organize os seus menus.» com «Nova aplicação».
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** Sai o botão olho que só repetia a ligação, se o título já leva ao detalhe. A contagem de menus só entra se o `ApplicationDTO` a tiver (D6).
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(applications): card title is the link (T06)`.

### Task 9: Detalhe da aplicação (T07)

**Files:**
- Modify: `src/features/applications/components/app-details.tsx`
- Delete: `src/components/back-button.tsx`
- Modify: `src/i18n/messages/{pt,en,fr}.json`
- Test: novo `src/__tests__/applications/app-details.test.tsx`

**Interfaces:**
- Consumes: `IGRPPageBreadcrumbs` (Task 1 explica o padrão); `MenuList` (Task 10).

- [ ] **Step 1: Testes.** `detail page has one heading and one way back` — «Voltar a Aplicações» → `/settings/applications`, um só `h1` com o nome e o tipo «Interna»; `tabs are links` — `nav` «Secções da aplicação» com «Detalhes» e «Menus» (contagem), `?tab=menus` mostra a lista; o separador muda logo (S3); `breadcrumb shows the application name`; `system apps cannot be edited`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** `IGRPDetailPage` (referência: `user-detail-view.tsx` do SP5). Os factos e a fotografia ficam no separador «Detalhes». As diferenças do `IGRPEntityHeader` (por exemplo, o ⋯ «Mais ações») vão no commit.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(applications): detail on IGRPDetailPage with tabs (T07)`.

### Task 10: Reordenar menus (T07#1, T07#2, T07#9)

**Files:**
- Modify: `src/features/menus/components/menu-list.tsx`, `menu-sortable-item.tsx`
- Modify: `src/i18n/messages/{pt,en,fr}.json` (`menus.*`)
- Test: `src/__tests__/menus/components/menu-list.test.tsx`, `menu-sortable-item.test.tsx`

- [ ] **Step 1: Testes.** `handle names the menu` — «Reordenar {nome}», ícone sem opacidade; `row menu has move actions` — ⋯ «Ações para {nome}» com «Editar menu», «Mover para cima», «Mover para baixo», «Eliminar menu»; `move up and down announce the new position` — «Mover para cima» desativado no primeiro, «Mover para baixo» no último; mover grava e a região de estado diz ««{nome}» movido para a posição {n} de {total}.»; `drag announcements are Portuguese` — `DndContext` recebe `accessibility.announcements` e `screenReaderInstructions` «Para reordenar, prima espaço na pega, use as setas e prima espaço para largar. Esc cancela.»; a lista tem `aria-label` «Menus, por ordem»; `menus load error offers retry` — `IGRPInlineError` com «Tentar novamente», sem a mensagem técnica.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** A gravação (`applyMenuChanges`, um `updateMenu` por menu movido) não muda.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(menus): Portuguese drag announcements and move actions (T07)`.

### Task 11: Recursos do departamento (M11)

**Files:**
- Modify: `src/features/permissions/components/resource-manage-modal.tsx`
- Modify: `src/i18n/messages/{pt,en,fr}.json` (`permissions.resources.*`)
- Test: novo `src/__tests__/permissions/resource-manage-modal.test.tsx`

- [ ] **Step 1: Testes.** `load failure offers retry` — se `useAvailableResources` ou `useDepartmentResources` falhar: «Não foi possível carregar os recursos.» · «Verifique a ligação e tente novamente.» com «Tentar novamente» (chama `refetch` dos dois), nunca o estado vazio; título «Recursos de {departamento}»; `removing a resource says it can be undone` — `IGRPAlertDialog variant="destructive"`: «Remover «{recurso}» de {departamento}?» · «Os perfis deste departamento deixam de ter acesso a este recurso. Pode voltar a adicioná-lo.» · «Remover recurso»; `a refused removal keeps the dialog open`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** Sai o `AlertDialog` primitivo e o botão pintado à mão (S13). O resto do modal não muda.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(permissions): resource modal error state and removal dialog (M11)`.

### Task 12: Auditoria (T18)

**Files:**
- Modify: `src/features/audit/components/audit-screen.tsx`, `access-report-columns.tsx`, `access-report-tab.tsx`, `report-query-panel.tsx`, `report-empty-state.tsx`, `src/features/audit/lib/panel-cookie.ts`, `src/features/audit/lib/audit-labels.ts`
- Modify: `src/i18n/messages/{pt,en,fr}.json` (`audit.*`)
- Test: `src/__tests__/audit/components/{audit-screen,access-report-tab,report-query-panel,report-empty-state}.test.tsx`, `src/__tests__/audit/audit-labels.test.ts`

- [ ] **Step 1: Testes.** `actions are in Portuguese` — `TOKEN_ISSUED`/«Token Issued» → «Token emitido», `SESSION_CREATED` → «Sessão iniciada», `ACCESS_DENIED` → «Acesso negado», `SESSION_EXPIRED` → «Sessão expirada», `SESSION_TERMINATED` → «Sessão terminada»; `unknown actions show raw in mono`; `anonymous user reads Anónimo`; `panel starts closed` — sem cookie, o painel está fechado e o resumo diz «Últimos 7 dias · sem filtros»; `module column hides without data`; `held roles filter is renamed` — «Perfis do utilizador»; `empty state matches the help` — «Nenhum evento corresponde aos filtros» · «O utilizador e a entidade têm de coincidir exatamente. Limpe os filtros para ver todos os eventos do período.» · «Limpar filtros»; `reports use IGRPTabs` — sem `Tabs` primitivo; cabeçalho «Auditoria» · «Entradas, tokens e acessos negados na plataforma.».
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementar.** Antes de escrever o mapa, lê o tipo de `action` no cliente TS `@igrp/platform-access-management-client-ts` e usa os nomes que ele dá (ver Decisões). A função `auditActionLabel(t, action): { label: string; known: boolean }` vive em `audit-labels.ts`.
- [ ] **Step 4:** PASS; gates; suite completa.
- [ ] **Step 5: Commit** `feat(audit): Portuguese actions, closed panel, IGRPTabs (T18)`.
