# Centro de Aplicações v3 — Referência de desenho

> **Caminhos**: `design/…` e `.interface-design/…` são relativos à raiz do workspace `igrp-horizon-workspace`, não a este repositório.

> **Acompanha**: [requirements.md](requirements.md) (o documento a aprovar), [validation.md](validation.md)
> **Não é um plano de tarefas.** O plano de cada subprojeto é escrito depois com `superpowers:writing-plans`. Este ficheiro dá a quem o escreve o mapa de desenho, a lista do que falta trocar, os pedidos ao DS e as lacunas de dados.
> **Board ↔ achados**: página «Rastreabilidade» do canvas e `design/briefing/matriz.md`

Todos os componentes vêm de `@igrp/igrp-framework-react-design-system`, salvo indicação em contrário.

---
## 1. Desenho: ecrã → template e componentes v3

| Board | SP | Rota | Template / componentes v3 | Sai da app |
|---|---|---|---|---|
| T12 | SP2 | `/settings/accounts/clients` | `IGRPListPage`, `IGRPTabs as="nav"`, `IGRPListToolbarSearch`, `IGRPFacetFilter`, `IGRPDataTable`, `IGRPStatusBadge`, `IGRPCopyTo`, `IGRPRowActions` | `search-input` (feito), `faceted-filter` (feito), `accounts-tabs` (Tabs primitivo) |
| T13 | SP2 | `/settings/accounts/clients/new` | `IGRPFormPage` (retorno), `IGRPForm`, `IGRPRadioGroup variant="card"`, `IGRPCombobox`, `IGRPCheckbox`, `IGRPInlineError` | — |
| M15 · M14 | SP2 | após registar · detalhe | `IGRPAlertDialog`, `IGRPFormDialog`, `IGRPCopyTo` | `sensitive-value-disclosure`, `copy-to-clipboard` (feito) |
| T14 | SP2 | `/settings/accounts/clients/[id]` | `IGRPDetailPage`, `IGRPEntityHeader` (ID copiável), `IGRPStatusBadge`, lista de definição | `back-button`, campo de ID só de leitura |
| T15 | SP2 | `/settings/accounts/services` | `IGRPListPage`, `IGRPTabs as="nav"`, `IGRPDataTable`, `IGRPStatusBadge`, `IGRPRowActions`, `IGRPLoadingState` | `search-input` (feito), `faceted-filter` (feito) |
| T16 | SP2 | `/settings/accounts/services/new` | `IGRPWizard`, `IGRPRadioGroup variant="card"`, `IGRPInlineError` | stepper local, `lib/wizard-state` (se o `IGRPWizard` controlar os passos) |
| T17 | SP2 | `/settings/accounts/services/[id]` | `IGRPDetailPage`, `IGRPEntityHeader`, `IGRPStatusBadge`, `IGRPAssignmentDialog` | pesquisa do `scoped-picker-dialog` |
| M12 · M13 · M16 · M17 | SP2 | diálogos de clientes e contas | `IGRPAlertDialog` (desativar: neutro; eliminar: `variant="destructive"` + `confirmText`), `IGRPCheckbox` | `confirmation-modal` (feito), `dialog-delete` (feito) |
| T10 | SP3 | `/settings/departments` | `IGRPTreeView`, `IGRPResponsivePanel`, `IGRPDetailPage` com `tabs` com `href`, `IGRPDataTable`, `IGRPInputSearch`, `IGRPRowActions`, `IGRPEmptyState`, `IGRPInlineError` | `dept-list-tree`, `dept-tree-item`, Sheet/Drawer locais, `dept-empty-state` |
| O1 | SP3 | `/settings/departments` < lg | `IGRPResponsivePanel` + o mesmo `IGRPTreeView` | segunda árvore em `dept-sidebar(-content)` |
| M02 · M03 | SP3 | diálogos de departamento | `IGRPFormDialog size="md"`, `IGRPForm`, `IGRPAlertDialog` + `confirmText` | `dept-form-dialog` (reescrito), `dept-delete-dialog` |
| M04 · M05 | SP3 | apps e menus do departamento | `IGRPFormDialog size="lg"` + `IGRPAssignmentList`, `IGRPStatusBadge`, `IGRPInlineError` | `manage-apps-modal`, `manage-menus-modal` (pesquisa e lista) |
| M06 · M07 | SP3 | menu | `IGRPFormDialog size="md"`, `IGRPSegmentedControl`, `IGRPCombobox` (grupo, ícone), `IGRPAlertDialog`, `useIGRPToast` | `menu-type-selector`, pesquisa do `menu-icon-picker` |
| M08 · M09 | SP5 | perfil | `IGRPFormDialog size="md"`, `IGRPAlertDialog` + `confirmText` (código em `code`) | `role-delete-dialog` |
| M10 | SP5 | permissões do perfil | `IGRPFormDialog size="lg"`, `IGRPDataTable` com «Linhas por página», `IGRPInputSearch` | pesquisa do `role-permissions-dialog` |
| T20 | SP4 | `/invite` | `IGRPAuthCardLayout`, `IGRPStepperProcess` ou `IGRPMultiStepForm`, `IGRPFormField`, OTP (decisão D3) | `invite-step-header`, `invite-card-shell` |
| T21 · M26 | SP4 | `/invite/accept` | `IGRPAuthCardLayout`, stepper, `IGRPAlertDialog`, `useIGRPToast` | `toast` do `sonner` direto (TOASTS#3) |
| T22 · T23 | SP4 | `/invite/pending`, `/invite/invite-error` | `IGRPAuthCardLayout`, `IGRPBrandLockup`, `IGRPInlineError` | `invite-error-state`, `invite-pending-state` (só a casca) |
| M21 | SP4 | convidar | `IGRPFormDialog size="md"`, `IGRPCombobox`, `IGRPMultiSelect` | Command* do `user-invite-dialog` |
| T08 | SP5 | `/settings/users` | `IGRPListPage`, `IGRPTabs as="nav"`, `IGRPDataTable`, `IGRPStatusBadge`, `IGRPRowActions`, `useIGRPToast` | `search-input` (feito), `confirmation-modal` (feito) |
| T09 | SP5 | `/settings/users/[id]` | `IGRPDetailPage`, `IGRPEntityHeader`, `IGRPTabs as="nav"`, `IGRPDataTable`, `IGRPRowActions` | `user-details-header`, pesquisa de `user-applications` |
| M22 · M18 · M19 | SP5 | atribuir perfis | `IGRPAssignmentDialog` (modo em lote, motivo), `IGRPCombobox`, `IGRPInputSearch` | `user-role-dialog`, `role-picker`/`scoped-picker-dialog` |
| M23 · M25 | SP5 | confirmações de utilizador | `IGRPAlertDialog` (`reason="required"` em terminar sessão) | `confirmation-modal` (feito) |
| T01 | SP6 | `/login` | `IGRPAuthForm` + `IGRPAuthCarousel` (next-ui), ou `IGRPSignInForm` | slides de texto da app |
| T03 | SP6 | `/` | `IGRPListPage`, `IGRPInputSearch` (atalho «/»), `IGRPCombobox`, `IGRPEmptyState`, `IGRPInlineError` | pesquisa do `app-catalog`, `app-center.css` (T03#5) |
| T04 · T05 | SP6 | `/profile`, `/settings` | `IGRPDetailPage`, `IGRPTabs as="nav"`, `IGRPSettingsPage` + `IGRPSettingsCard`; `error.tsx` do perfil | `settings-card` |
| T06 · T07 | SP6 | `/settings/applications`, `[code]` | `IGRPListPage` (cartões), `IGRPDetailPage`, `IGRPSortableList`, `IGRPStatusBadge`, `IGRPRowActions` («Mover para cima/baixo») | `search-input` (feito), `faceted-filter` (feito), `applications-toolbar` |
| M01 · M11 | SP6 | aplicação e recursos | `IGRPFormDialog size="md"`, `IGRPAssignmentDialog size="lg"`, `IGRPAlertDialog variant="destructive"` | `confirmation-modal` (feito), pesquisas do `resource-manage-modal` e `permission-list` |
| T18 | SP6 | `/settings/audit` | `IGRPListPage`, `IGRPListToolbar*` + `Collapsible` fechado, `IGRPDatePickerRange`, `IGRPFacetFilter`, `IGRPDataTable`, `IGRPStatusBadge` | `audit-status-badge`, `report-empty-state`, `report-pager`, `sortable-header` |
| T19 | SP-Marca | `/settings/customization` | `IGRPSettingsPage`, `IGRPInputColor`, `IGRPInputFile`, `IGRPUnsavedChangesBar` | `color-field`, `file-upload-field`, `unsaved-changes-bar` (feito) |
| M27 · M28 | SP6 | partilhados | `IGRPAlertDialog` com `confirmText` | `components/dialog-delete` (feito) (M28#2 deixa de existir) |
| M29–M32 | SP1 | partilhados | `IGRPFacetFilter`, `IGRPDatePickerRange`/`IGRPCalendarRange`, `IGRPCombobox` (ícone), `IGRPRowActions` | `faceted-filter` (feito), `report-date-range`, `menu-icon-picker` |
| Toasts | SP1 | global | `useIGRPToast()` com `id` fixo por ação, plural ICU | `sonner` direto, chaves mortas |

`(feito)` marca o que já saiu da app no commit `b1c7819`. A coluna «SP» diz o subprojeto de [requirements.md](requirements.md) §7 que trata o ecrã.

## 2. Componentes locais por trocar (SP1, salvo indicação)

| Local (`src/components/…` ou feature) | Usos | Substituto no DS v3 | Nota |
|---|---|---|---|
| 13 pesquisas feitas à mão (S18): `dept-list-simple-container`, `dept-menu`, `dept-sidebar-content`, `manage-apps-modal`, `manage-menus-modal`, `menu-icon-picker`, `permission-list`, `resource-manage-modal`, `role-permissions-dialog`, `role-tree-list`, `scoped-picker-dialog`, `user-applications`, `app-catalog` | 13 | `IGRPListToolbarSearch` (listas) · `IGRPInputSearch` (campos com rótulo) | `user-role-dialog` também tem uma |
| `selectable-data-table` + `use-membership-editor` | 2 | `IGRPDataTable` com seleção controlada, ou `IGRPAssignmentList` | SP3 (M10) e SP5 (M22) |
| `sensitive-value-disclosure` | 3 | sem equivalente; `IGRPCopyTo` para a cópia | SP2 (M15) decide a forma final |
| `multi-select-field` | 1 | `IGRPMultiSelect` | `user-invite-dialog` (M21, SP4) |
| `chip-input` | 1 | `IGRPTagInput` | URIs de redirecionamento (T13) |
| `limited-textarea-field` | 4 | `IGRPTextarea` com `maxLength` | confirmar se mostra o contador |
| `file-upload-field`, `branding/color-field` | 2 | `IGRPInputFile`, `IGRPInputColor` | SP-Marca (T19#3) |
| `back-button` | 1 | retorno do `IGRPDetailPage` | SP6 (T07) |
| `button-link`, `button-link-tooltip` | 2 | `IGRPButton` com `asChild` + `Link` | |
| `not-found` | 2 | `IGRPEmptyState kind` ou `not-found.tsx` da rota | |
| `audit-status-badge`, classes `.status-*` de `app-center.css` | 3 | `IGRPStatusBadge` | apagar as classes quando o último uso sair |
| `dept-empty-state`, `report-empty-state` | 8 | `IGRPEmptyState` | |
| `report-pager`, `sortable-header` | 2 | paginação e ordenação do `IGRPDataTable` | SP6 (T18) |
| Tabs primitivos entre rotas (`accounts-tabs`, `user-details-tabs`, …) | — | `IGRPTabs as="nav"` | |
| `DropdownMenu` nas `*-columns.tsx` | — | `IGRPRowActions` | |
| `toast` do `sonner` em `accept-invite-page` | 1 | `useIGRPToast()` com `id` fixo | TOASTS#3 |
| `components/home-overview`, `copy-button`, `(igrp)/_page.tsx` | 3 | — | vêm do template e não são usados: apagar com as chaves `home.*` |

## 3. Pedidos ao DS (`shared/frontend/nextjs`)

Já disponível, sem pedido: `IGRPAssignmentDialog` tem `assigned` («Já atribuído») e `showReason` (M22).

Abrir quando o subprojeto precisar; até lá, contorno com `shortcut:` (decisão D4).

| Pedido | Porquê | Contorno atual |
|---|---|---|
| `IGRPListToolbarSearch` com `disabled`, botão de limpar e Escape | a pesquisa local tinha os três; as barras de listas não se desativam enquanto carregam | nenhum: sem `disabled` nem limpar |
| `IGRPCombobox` com `disabledReason` | desativado, esconde o `helperText` | parágrafo por baixo, `shortcut:` em `oauth-client-form-sections.tsx` |
| FilterPanel fechado com resumo | T18; `IGRPListToolbar*` + `Collapsible` se só houver um uso | composição local em SP6 |
| ErrorState de página com marca | T23#1 | confirmar se o `status="error"` dos templates chega |

## 4. Lacunas de dados a confirmar (D6)

| Board | Precisa de | Verificar em |
|---|---|---|
| M22, T09#6 | motivo de atribuição e de revogação que entra na auditoria | cliente TS de perfis do utilizador |
| M17 | quem usa a conta de serviço | cliente TS de contas de serviço |
| T18#1 | código da ação para mapear para o catálogo PT | modelo `AuditEvent` |
| T08#2 | data de expiração do convite | modelo do convite |

Se faltar um dado, o ecrã mostra o que existe e a lacuna fica como pedido à equipa da API.

## 5. Riscos

- **DS em pré-lançamento.** Uma nova `0.3.0-next.*` pode mudar props a meio de um subprojeto. Fixe a versão exata no início de cada um.
- **Largura da fonte.** A Atkinson é mais larga do que a Geist: rever botões, colunas e diálogos a 1440 px e a 375 px.
- **Testes de texto.** Milhares agrupados («1.284») e erros em duplicado (campo e resumo do `IGRPForm`) partem testes sem haver defeito.
- **Biome.** `pnpm lint` formata também `docs/`, `README.md` e `CLAUDE.md`: reverter essas mudanças antes do commit.
- **Diálogos com Promise.** O `IGRPAlertDialog` fecha quando a Promise resolve; um fluxo que continua no mesmo componente (rodar segredo) tem de ignorar esse fecho.
