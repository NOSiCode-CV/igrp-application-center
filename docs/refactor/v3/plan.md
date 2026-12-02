# Centro de Aplicações v3 — Plano de implementação

> **Caminhos**: `design/…` e `.interface-design/…` são relativos à raiz do workspace `igrp-horizon-workspace`, não a este repositório.

> **Acompanha**: [requirements.md](requirements.md), [validation.md](validation.md)
> **Módulo**: `access-management/frontend/application-center` (abreviado `AC/`), branch `refactor/app-center-v3`
> **Depende de**: `@igrp/*` `0.3.0-next.*` publicados com a tag `next` a partir de `shared/frontend/nextjs` `refactor/ds-v3`
> **Board ↔ achados**: página «Rastreabilidade» do canvas e `design/briefing/matriz.md`

Todos os componentes vêm de `@igrp/igrp-framework-react-design-system`, salvo indicação em contrário.

---

## 1. Desenho: ecrã → template e componentes v3

| Board | Rota | Template / componentes v3 | Sai da app |
|---|---|---|---|
| T12 | `/settings/accounts/clients` | `IGRPListPage`, `IGRPTabs as="nav"`, `IGRPListToolbarSearch`, `IGRPFacetFilter`, `IGRPDataTable`, `IGRPStatusBadge`, `IGRPCopyTo`, `IGRPRowActions` | `search-input`, `faceted-filter`, `accounts-tabs` (Tabs primitivo) |
| T13 | `/settings/accounts/clients/new` | `IGRPFormPage` (retorno), `IGRPForm`, `IGRPRadioGroup variant="card"`, `IGRPCombobox`, `IGRPCheckbox`, `IGRPInlineError` | — |
| M15 · M14 | após registar · detalhe | `IGRPAlertDialog`, `IGRPFormDialog`, `IGRPCopyTo` | `sensitive-value-disclosure`, `copy-to-clipboard` |
| T14 | `/settings/accounts/clients/[id]` | `IGRPDetailPage`, `IGRPEntityHeader` (ID copiável), `IGRPStatusBadge`, lista de definição | `back-button`, campo de ID só de leitura |
| T15 | `/settings/accounts/services` | `IGRPListPage`, `IGRPTabs as="nav"`, `IGRPDataTable`, `IGRPStatusBadge`, `IGRPRowActions`, `IGRPLoadingState` | `search-input`, `faceted-filter` |
| T16 | `/settings/accounts/services/new` | `IGRPWizard`, `IGRPRadioGroup variant="card"`, `IGRPInlineError` | stepper local, `lib/wizard-state` (se o `IGRPWizard` controlar os passos) |
| T17 | `/settings/accounts/services/[id]` | `IGRPDetailPage`, `IGRPEntityHeader`, `IGRPStatusBadge`, `IGRPAssignmentDialog` | pesquisa do `scoped-picker-dialog` |
| M12 · M13 · M16 · M17 | diálogos de clientes e contas | `IGRPAlertDialog` (desativar: neutro; eliminar: `variant="destructive"` + `confirmText`), `IGRPCheckbox` | `confirmation-modal`, `dialog-delete` |
| T10 | `/settings/departments` | `IGRPTreeView`, `IGRPResponsivePanel`, `IGRPDetailPage` com `tabs` com `href`, `IGRPDataTable`, `IGRPInputSearch`, `IGRPRowActions`, `IGRPEmptyState`, `IGRPInlineError` | `dept-list-tree`, `dept-tree-item`, Sheet/Drawer locais, `dept-empty-state` |
| O1 | `/settings/departments` < lg | `IGRPResponsivePanel` + o mesmo `IGRPTreeView` | segunda árvore em `dept-sidebar(-content)` |
| M02 · M03 | diálogos de departamento | `IGRPFormDialog size="md"`, `IGRPForm`, `IGRPAlertDialog` + `confirmText` | `dept-form-dialog` (reescrito), `dept-delete-dialog` |
| M04 · M05 | apps e menus do departamento | `IGRPFormDialog size="lg"` + `IGRPAssignmentList`, `IGRPStatusBadge`, `IGRPInlineError` | `manage-apps-modal`, `manage-menus-modal` (pesquisa e lista) |
| M06 · M07 | menu | `IGRPFormDialog size="md"`, `IGRPSegmentedControl`, `IGRPCombobox` (grupo, ícone), `IGRPAlertDialog`, `useIGRPToast` | `menu-type-selector`, pesquisa do `menu-icon-picker` |
| M08 · M09 | perfil | `IGRPFormDialog size="md"`, `IGRPAlertDialog` + `confirmText` (código em `code`) | `role-delete-dialog` |
| M10 | permissões do perfil | `IGRPFormDialog size="lg"`, `IGRPDataTable` com «Linhas por página», `IGRPInputSearch` | pesquisa do `role-permissions-dialog` |
| T20 | `/invite` | `IGRPAuthCardLayout`, `IGRPStepperProcess` ou `IGRPMultiStepForm`, `IGRPFormField`, OTP (questão 3) | `invite-step-header`, `invite-card-shell` |
| T21 · M26 | `/invite/accept` | `IGRPAuthCardLayout`, stepper, `IGRPAlertDialog`, `useIGRPToast` | `toast` do `sonner` direto (TOASTS#3) |
| T22 · T23 | `/invite/pending`, `/invite/invite-error` | `IGRPAuthCardLayout`, `IGRPBrandLockup`, `IGRPInlineError` | `invite-error-state`, `invite-pending-state` (só a casca) |
| M21 | convidar | `IGRPFormDialog size="md"`, `IGRPCombobox`, `IGRPMultiSelect` | Command* do `user-invite-dialog` |
| T08 | `/settings/users` | `IGRPListPage`, `IGRPTabs as="nav"`, `IGRPDataTable`, `IGRPStatusBadge`, `IGRPRowActions`, `useIGRPToast` | `search-input`, `confirmation-modal` |
| T09 | `/settings/users/[id]` | `IGRPDetailPage`, `IGRPEntityHeader`, `IGRPTabs as="nav"`, `IGRPDataTable`, `IGRPRowActions` | `user-details-header`, pesquisa de `user-applications` |
| M22 · M18 · M19 | atribuir perfis | `IGRPAssignmentDialog` (modo em lote, motivo), `IGRPCombobox`, `IGRPInputSearch` | `user-role-dialog`, `role-picker`/`scoped-picker-dialog` |
| M23 · M25 | confirmações de utilizador | `IGRPAlertDialog` (`reason="required"` em terminar sessão) | `confirmation-modal` |
| T01 | `/login` | `IGRPAuthForm` + `IGRPAuthCarousel` (next-ui), ou `IGRPSignInForm` | slides de texto da app |
| T03 | `/` | `IGRPListPage`, `IGRPInputSearch` (atalho «/»), `IGRPCombobox`, `IGRPEmptyState`, `IGRPInlineError` | pesquisa do `app-catalog`, `app-center.css` (T03#5) |
| T04 · T05 | `/profile`, `/settings` | `IGRPDetailPage`, `IGRPTabs as="nav"`, `IGRPSettingsPage` + `IGRPSettingsCard`; `error.tsx` do perfil | `settings-card` |
| T06 · T07 | `/settings/applications`, `[code]` | `IGRPListPage` (cartões), `IGRPDetailPage`, `IGRPSortableList`, `IGRPStatusBadge`, `IGRPRowActions` («Mover para cima/baixo») | `search-input`, `faceted-filter`, `applications-toolbar` |
| M01 · M11 | aplicação e recursos | `IGRPFormDialog size="md"`, `IGRPAssignmentDialog size="lg"`, `IGRPAlertDialog variant="destructive"` | `confirmation-modal`, pesquisas do `resource-manage-modal` e `permission-list` |
| T18 | `/settings/audit` | `IGRPListPage`, `IGRPListToolbar*` + `Collapsible` fechado, `IGRPDatePickerRange`, `IGRPFacetFilter`, `IGRPDataTable`, `IGRPStatusBadge` | `audit-status-badge`, `report-empty-state`, `report-pager`, `sortable-header` |
| T19 | `/settings/customization` | `IGRPSettingsPage`, `IGRPInputColor`, `IGRPInputFile`, `IGRPUnsavedChangesBar` | `color-field`, `file-upload-field`, `unsaved-changes-bar` |
| M27 · M28 | partilhados | `IGRPAlertDialog` com `confirmText` | `components/dialog-delete` (M28#2 deixa de existir) |
| M29–M32 | partilhados | `IGRPFacetFilter`, `IGRPDatePickerRange`/`IGRPCalendarRange`, `IGRPCombobox` (ícone), `IGRPRowActions` | `faceted-filter`, `report-date-range`, `menu-icon-picker` |
| Toasts | global | `useIGRPToast()` com `id` fixo por ação, plural ICU | `sonner` direto, chaves mortas |

## 2. Fases

Cada fase é um MR no submódulo (`refactor/app-center-v3` → MR para `development`, só quando o developer pedir). Cada MR termina com os gates verdes e o bump do ponteiro na raiz.

### Fase 0 · Fechar a atualização para o DS v3

Já feito no commit `a1ed608`: pacotes `@igrp/*` em `0.3.0-next.*`, Next 16, `proxy.ts`, fontes Atkinson (migração 113) e o import dos tokens.

1. Corra `pnpm install` (o `node_modules` local ainda tem as versões antigas) e confirme no registo as versões com a tag `next`.
2. Suba o `@tanstack/react-table` para `^9`, como o DS pede.
3. Verifique que `/` só tem uma página: hoje existem `(igrp)/page.tsx` e `(igrp)/(home)/page.tsx`.
4. Em `globals.css`, troque `outline-focus-ring/50` pelo contorno opaco da migração 114 e tire `app-center.css` (T03#5). Troque `ring-ring` / `outline-ring` / `var(--ring)` por `focus-visible:focus-ring` (27 ficheiros).
5. Troque `text-primary` usado em texto ou ligações por `text-link` (37 ficheiros a rever), e `bg-destructive` com texto branco por `bg-destructive-solid`.
6. Corrija os tipos do TanStack v9: tipos importados do DS e `RowSelectionState` com `Record<string, true>`.
7. Aplique a decisão da questão 1 (`validationMode`) em todos os `IGRPForm`.
8. Corrija os testes que partem por causa do DS: erros em duplicado, milhares agrupados, ARIA do filtro por faceta e `IGRPSwitch` sem `onSave`.
9. Reveja a Personalização contra a nova regra de marca (questão 2).
10. Atualize `AGENTS.md`: tire `MIGRATED_FOLDERS` e acrescente o DS v3.

**Feito quando:** `check:ui`, `typecheck`, `test` e `lint` passam, e a app abre em preview e com sessão real sem erros na consola.

### Fase 1 · Componentes partilhados

Troca mecânica, sem mudar os ecrãs além do que o componente do DS já faz:

- `confirmation-modal` e `dialog-delete` → `IGRPAlertDialog` (todas as confirmações, com textos do board).
- `search-input` e as 13 pesquisas feitas à mão → `IGRPInputSearch` / `IGRPListToolbarSearch` (S18).
- `faceted-filter` → `IGRPFacetFilter`; badges de estado → `IGRPStatusBadge`; menus ⋯ → `IGRPRowActions`.
- `inline-error`, `loading`, estados vazios locais → `IGRPInlineError`, `IGRPLoadingState`, `IGRPEmptyState`.
- `copy-to-clipboard`, `sensitive-value-disclosure` → `IGRPCopyTo`; `multi-select-field`, `chip-input` → `IGRPMultiSelect`.
- `sonner` direto → `useIGRPToast()`, com `id` fixo em cada ação que pode falhar (TOASTS#1, TOASTS#3).
- Apague cada componente local quando o último uso sair (TOASTS#7).

**Feito quando:** nenhum import dos componentes locais da tabela 1.2 de requirements.md, e os gates verdes.

### Fases 2–6 · Um fluxo por fase, pela ordem do canvas

| Fase | Fluxo | Boards | Achados críticos |
|---|---|---|---|
| 2 | OAuth e contas de serviço | T12–T17, M12–M17 | T13, M15 (segredo mostrado uma vez) |
| 3 | Departamentos | T10, O1, M02–M07 | árvore única (O1#1), teclado na árvore |
| 4 | Convites | T20–T23, M21, M26 | T20#1 (convite inválido), T21#1 (toast após recarregar) |
| 5 | Utilizadores e perfis | T08, T09, M08–M10, M18–M25 | M22 (atribuição em lote), T09#6 (superadministrador) |
| 6 | Entrada e definições + outras superfícies | T01–T07, T18, T19, M01, M11, M27–M32, Toasts | T19#1 (contraste), T18#1 (catálogo de ações) |

Em cada fase, por board:

1. Leia o board e a sua linha da página «Rastreabilidade».
2. Troque a estrutura pelo template da tabela §1.
3. Ponha os textos do board em `pt.json`.
4. Implemente os estados vazio, a carregar e erro, e o layout a 375 px.
5. Escreva os testes de §4.
6. Marque cada achado do board como «código» em `design/briefing/cobertura.md`.

### Fase 7 · Auditoria v3

1. Corra `/improve-ui` (só relatório) a cada fluxo.
2. Refaça a auditoria pelo método das auditorias v2: 1440 px e 375 px, em claro e escuro.
3. Compare o resultado com `design/briefing/matriz.md`. Um achado só fecha se a auditoria o confirmar no código.

## 3. Pedidos ao DS (`shared/frontend/nextjs`)

Abrir só se a fase precisar e o componente do DS não chegar:

- **FilterPanel** fechado com resumo (T18). Se a composição `ListToolbar` + `Collapsible` aparecer em mais de um ecrã, deve passar a componente do DS.
- **ErrorState** de página com marca (T23#1). Confirmar se o `status="error"` do `IGRPDetailPage`/`IGRPAuthCardLayout` chega.
- **`IGRPAssignmentDialog` com itens bloqueados** («Já atribuído») e motivo opcional (M22). Confirmar as props antes da Fase 5.
- **`IGRPListToolbarSearch` com `disabled`, botão de limpar e Escape** (encontrado na Fase 1). A pesquisa local tinha os três; a do DS não. Hoje as barras de listas não se desativam durante o carregamento.
- **`IGRPCombobox` com `disabledReason`** (encontrado na Fase 1). Desativado, o combobox esconde o `helperText`, por isso o motivo do bloqueio («Fixa enquanto a conta de serviço … existir») é mostrado por baixo, com um comentário `shortcut:` em `oauth-client-form-sections.tsx`.

## 4. Testes

| Seam | O quê | Exemplos já existentes |
|---|---|---|
| Componente da feature (Vitest + Testing Library) | comportamento do board: papéis, nomes acessíveis, textos do catálogo, foco, `aria-disabled` | `src/__tests__/<domain>/*` |
| Lógica pura | contadores com plural, mapeamento de estados para `IGRPStatusBadge`, catálogo das ações de auditoria | `src/features/*/lib/*.test.ts` |
| Gate de UI | `pnpm check:ui` | `scripts/check-ui-rules.mjs` |

Casos obrigatórios por padrão:

- **Confirmação destrutiva:** o botão fica `aria-disabled` até o texto coincidir; durante o pedido mostra «A eliminar…» com o foco no botão; com erro, o diálogo fica aberto e mostra o erro.
- **Formulário:** com o envio vazio aparecem as mensagens no imperativo; o foco segue a decisão da questão 1.
- **Lista:** existem os estados vazio, sem resultados, erro com «Tentar novamente» e a carregar com `role="status"`.
- **Toast:** duas falhas seguidas da mesma ação dão um só toast, e o toast de erro não fecha sozinho.
- **Árvore:** as setas movem o foco, e só os nós com filhos têm `aria-expanded`.

## 5. Riscos

- **TanStack v9.** Toca em todas as tabelas, por isso a Fase 0 é obrigatória antes de qualquer ecrã.
- **Marca.** A regra só `--primary` pode partir marcas já guardadas (questão 2).
- **Largura da fonte.** A Atkinson é mais larga do que a Geist. Rever botões, colunas e diálogos a 1440 px e a 375 px.
- **Testes de texto.** Os milhares agrupados e os erros em duplicado partem testes existentes sem que haja um defeito.
- **DS em pré-lançamento.** Uma nova `0.3.0-next.*` pode mudar props a meio das fases. Fixe a versão exata em cada fase.

## 6. Lacunas de dados a confirmar (questão 4)

| Board | Precisa de | Verificar em |
|---|---|---|
| M22, T09#6 | motivo de atribuição e de revogação que entra na auditoria | cliente TS de perfis do utilizador |
| M17 | quem usa a conta de serviço | cliente TS de contas de serviço |
| T18#1 | código da ação para mapear para o catálogo PT | modelo `AuditEvent` |
| T08#2 | data de expiração do convite | modelo do convite |

Se faltar um dado, o ecrã mostra o que existe e a lacuna fica como pedido à equipa da API. O ecrã não deve inventar o dado.
