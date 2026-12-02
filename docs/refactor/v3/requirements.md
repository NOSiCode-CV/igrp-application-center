# Centro de Aplicações v3 — Requisitos

> **Caminhos**: `design/…` e `.interface-design/…` são relativos à raiz do workspace `igrp-horizon-workspace`, não a este repositório.

> **Funcionalidade**: aplicar o DS v3 (Horizon, Atlântico) e o design do canvas «Application Center v3» ao Centro de Aplicações
> **Módulo**: `access-management/frontend/application-center` (branch `refactor/app-center-v3`)
> **Fase do plano de design**: Fase 7 — Código, passo «access-management» (`design/plano-implementacao.md`)
> **Estado**: rascunho — por rever
> **Documentos**: [plan.md](plan.md) (desenho técnico, fases e testes), [validation.md](validation.md)
> **Fontes de design**: canvas https://claude.ai/artifact/9VDxW69BXZYWatCpcRcxN3 (32 boards + página «Rastreabilidade»), `.interface-design/system.md` (R01–R48), `design/briefing/matriz.md`, `design/briefing/cobertura.md`

---

## 1. Revisão do estado atual (02/12/2026)

### 1.1 O que a app tem hoje

| Item | Estado |
|---|---|
| Pacotes `@igrp/*` | Em `0.3.0-next.*` desde o commit `a1ed608` («align App Center with the v3 template»): DS `0.3.0-next.0`, `framework-next`/`-next-ui`/`-next-auth`/`-next-types` `0.3.0-next.1`, `-next-i18n` `0.3.0-next.0`. O cliente `platform-access-management-client-ts` continua em `0.2.0-beta.21`. |
| Branch `refactor/app-center-v3` | 1 commit à frente de `development` (`a1ed608`). Esse commit alinha a casca com o template v3: Next 16, `middleware.ts` → `proxy.ts`, fontes Atkinson, tokens do DS, login/logout e a nova página inicial. **Não toca nos ecrãs das features.** |
| TanStack Table | **Continua em `8.21.3`.** O DS `0.3.0-next.0` pede `^9` (peer dependency). |
| Next.js | 16.4.6. |
| Resíduos do v2 | 27 ficheiros com `ring-ring`/`outline-ring`/`var(--ring)`, 37 com `text-primary`, `globals.css` com `outline-focus-ring/50` e `app-center.css` ainda importado. |
| `pnpm check:ui` | Passava antes do `a1ed608`. Ainda não foi corrido depois dele. |
| `typecheck` / `test` / `lint` | Job `validate` em modo consultivo, com dívida antiga. Não se sabe se passa. |
| i18n | next-intl 4 com o catálogo do framework. `MIGRATED_FOLDERS` já não existe. `AGENTS.md` ainda o refere. |

### 1.2 Componentes locais que duplicam o DS v3

| Local (app) | Ficheiros | Substituto no DS v3 |
|---|---|---|
| `components/confirmation-modal` (ConfirmDialog) | 9 | `IGRPAlertDialog` (`confirmText`, `reason`, `onAction` com Promise) |
| `components/dialog-delete` (`IGRPDialogDelete` local) | 5 | `IGRPAlertDialog variant="destructive"` + `confirmText` |
| `components/data-table/search-input` + 13 pesquisas feitas à mão (S18) | 6 + 13 | `IGRPInputSearch` / `IGRPListToolbarSearch` |
| `components/data-table/faceted-filter` | 4 | `IGRPFacetFilter` / `IGRPDataTableFilterFaceted` |
| `audit-status-badge` e badges de estado soltos | 3+ | `IGRPStatusBadge` |
| `dept-empty-state`, `report-empty-state` | 8 | `IGRPEmptyState` |
| `components/inline-error` | 22 | `IGRPInlineError` |
| `components/loading` | — | `IGRPLoadingState` / `Skeleton` |
| menus ⋯ feitos com `DropdownMenu` nas `*-columns` | — | `IGRPRowActions` |
| `copy-to-clipboard`, `sensitive-value-disclosure` | 2 | `IGRPCopyTo` |
| `unsaved-changes-bar` | 1 | `IGRPUnsavedChangesBar` |
| `multi-select-field`, `chip-input` | 2 | `IGRPMultiSelect` |
| `back-button` | — | retorno do `IGRPDetailPage` |
| `color-field`, `file-upload-field` (T19#3) | 8 | `IGRPInputColor`, `IGRPInputFile` |
| stepper do assistente feito à mão (T16) | — | `IGRPWizard` |
| árvore de departamentos + Sheet/Drawer (T10, O1) | — | `IGRPTreeView` + `IGRPResponsivePanel` |
| listas de atribuição (M04, M05, M22) | — | `IGRPAssignmentList` / `IGRPAssignmentDialog` |
| seletor de tipo de menu com RadioGroup (M06) | — | `IGRPSegmentedControl` |
| `sonner` importado diretamente (TOASTS#3) | 1 | `useIGRPToast()` com `id` fixo |
| `report-pager`, `sortable-header` (T18) | 2 | paginação e ordenação do `IGRPDataTable` |
| separadores `Tabs` primitivos entre rotas | — | `IGRPTabs as="nav"` |
| `app-center.css` (T03#5) | 2 | tokens do DS |

### 1.3 Como o DS v3 cobre o catálogo do canvas

O DS v3 tem quase todos os componentes que os boards nomeiam. Há cinco diferenças de nome ou falhas:

| Nome no canvas | No DS v3 | Decisão |
|---|---|---|
| ConfirmDialog, DestructiveConfirmDialog | `IGRPAlertDialog` (`variant`) | Usar `IGRPAlertDialog`. Não criar um wrapper local. |
| ErrorState | não existe | Usar `IGRPInlineError` ou o `status="error"` dos templates de página. |
| FilterPanel (T18) | não existe | Usar `IGRPListToolbar*` + `Collapsible` fechado com resumo. **Pedir ao DS** se a composição se repetir. |
| StickyActionBar (T19) | `IGRPUnsavedChangesBar` / `IGRPPageFooter isSticky` | Usar `IGRPUnsavedChangesBar`. A altura reservada vem de `--action-bar-h`. |
| AuthPage, BrandLogo | `IGRPAuthCardLayout`, `IGRPBrandLockup` | Usar os nomes do DS. |

## 2. Problema

O Centro de Aplicações usa o DS v2 e uns 25 componentes locais que repetem o que o DS v3 já faz, cada um com o seu comportamento. As auditorias v2 encontraram mais de 300 problemas. O canvas v3 resolve-os, mas só no desenho. Hoje a pessoa vê, por exemplo:

- diálogos de eliminar e desativar com textos, larguras e foco diferentes;
- pesquisas, filtros e badges de estado diferentes em cada lista;
- caminhos com UUID, títulos em inglês e «Voltar» repetido;
- erros que mostram a exceção crua ou que fecham sozinhos;
- a 375 px, páginas que alargam e estados que desaparecem.

## 3. Solução

Pôr a app no DS v3 (`0.3.0-next.*`) e trocar cada componente local pelo componente do DS. Depois, ajustar cada ecrã ao board correspondente do canvas, com os textos, os estados e o comportamento a 375 px que o board mostra. Cada achado que um board resolve (`T08#1`, `S18`, …) passa a estar resolvido também no código. A Fase 7 termina com uma auditoria v3 feita pelo mesmo método das auditorias v2.

## 4. Histórias de utilizador

### Transversais (todos os ecrãs)

1. Como utilizador, quero ver a identidade Atlântico e a fonte Atkinson Hyperlegible em toda a app, para reconhecer a plataforma iGRP.
2. Como utilizador de teclado, quero um só anel de foco visível em todos os controlos, para saber sempre onde estou (R04, S21).
3. Como utilizador, quero um só `h1` por página e um único retorno nos detalhes («← Utilizadores»), para não ter dois caminhos para o mesmo sítio (R24, S25, S26).
4. Como utilizador, quero o caminho (breadcrumb) em PT com o nome da entidade, nunca um UUID, para saber onde estou (R25, S1).
5. Como utilizador, quero que o separador do browser diga «{página} · Centro de Aplicações», para encontrar o separador certo (R28, S9).
6. Como utilizador, quero separadores que mudam logo e que são rotas, para poder partilhar o URL (R26, S3).
7. Como utilizador a 375 px, quero que nenhuma página alargue e que o estado de cada linha continue visível, para trabalhar no telemóvel (R27, S2, S4).
8. Como utilizador, quero a mesma pesquisa «Pesquisar…» em todas as listas e diálogos, para não ter de aprender várias (S18, S10).
9. Como utilizador, quero o estado de cada entidade num badge igual em toda a app, com texto e não só cor (R29, S23).
10. Como utilizador, quero um só menu ⋯ por linha com o nome da linha no rótulo, para saber a que linha se aplica (R23, S19).
11. Como utilizador de leitor de ecrã, quero ouvir «A carregar…» uma vez por página e ver um skeleton, em vez de vários spinners (R14, S8).
12. Como utilizador, quero que vazio, sem resultados e erro sejam estados diferentes, cada um com o próximo passo (R14, R15).
13. Como utilizador, quero que as mensagens de erro digam o que falhou e o que fazer, nunca a exceção crua (R15, T03#2).
14. Como utilizador, quero que um toast de erro não feche sozinho e que uma nova falha atualize o toast em vez de empilhar outro (TOASTS#1, R06).
15. Como utilizador, quero confirmações com a pergunta e o nome («Eliminar o menu «Relatórios»?») e um botão com verbo e objeto, nunca «Confirmar» (R21, S20).
16. Como utilizador, quero que um diálogo fique aberto com «A eliminar…» enquanto o pedido corre e mostre o erro dentro dele se falhar (R20, S7).
17. Como utilizador, quero que «Desativar» tenha tom neutro e só «Eliminar» seja vermelho, porque desativar é reversível (M12#1).
18. Como utilizador, quero escrever o código ou o nome para confirmar eliminações graves, com o botão desativado até o texto coincidir (M03#1, M28#1).
19. Como utilizador, quero formulários que validam no envio com mensagens no imperativo («Indique o nome.») ligadas ao campo (R13, S11, S22).
20. Como utilizador, quero o asterisco com a legenda «* obrigatório» uma vez por formulário (R11).
21. Como utilizador, quero diálogos de tamanho `sm`/`md`/`lg` com cabeçalho e rodapé fixos e a ação primária em cima a 375 px (R19, S24).
22. Como utilizador, quero todos os textos em PT-PT, em sentence case e sem «Você» (R32).

### Fluxo 1 · Clientes OAuth e contas de serviço (T12–T17, M12–M17)

23. Como administrador, quero «Registar cliente» no cabeçalho da lista, como em todas as listas (T12#1).
24. Como administrador, quero o ID do cliente junto ao nome com um botão de copiar, para o usar noutro sistema (T12#2).
25. Como administrador, quero «Clientes OAuth / Contas de serviço» como navegação entre rotas, não como separadores falsos (T12#3).
26. Como administrador, quero registar um cliente com tipos em cartões e termos OAuth em PT com o termo técnico entre parênteses (T13, S15).
27. Como administrador, quero ver o segredo uma só vez, com «Copiar» e o aviso de que não volta a aparecer (M15, M14).
28. Como administrador, quero no detalhe do cliente o estado do segredo e «Rodar segredo», sem campos desativados a fingir (T14#2).
29. Como administrador, quero a coluna «Acesso» com «2 perfis · 1 permissão direta», com plural certo (T15#1).
30. Como administrador, quero criar uma conta de serviço num assistente com passos claros e «Cancelar» também a 375 px (T16).
31. Como administrador, quero métricas com nomes claros no detalhe da conta: «Permissões via perfis», «Permissões diretas», «Total (sem repetidos)» (T17#2).
32. Como administrador, quero saber, antes de eliminar uma conta, quem a usa, e decidir se elimino também o cliente OAuth (M17#1).

### Fluxo 2 · Departamentos (T10, O1, M02–M07)

33. Como administrador, quero a contagem «3 departamentos (9 com subdepartamentos)» (T10#2).
34. Como administrador de teclado, quero andar na árvore com as setas, com `aria-selected` e `aria-expanded` só nos nós com filhos (T10).
35. Como administrador a 375 px, quero a árvore atrás de um botão que mostra o departamento atual, sem empurrar o conteúdo (O1, T10#1).
36. Como administrador, quero «Criar e adicionar outro» para criar vários departamentos seguidos (M02#2).
37. Como administrador, quero gerir aplicações e menus de um departamento numa lista com pesquisa, contador «4 de 7 adicionadas» e erro com «Tentar novamente» (M04, M05).
38. Como administrador, quero escolher «Página interna» ou «Página externa» num controlo segmentado e manter o que escrevi se a gravação falhar (M06).

### Fluxo 3 · Convites (T20–T23, M21, M26)

39. Como pessoa convidada, quero confirmar o email e o código num assistente legível, com o foco no título a cada passo (T20, T21#2).
40. Como pessoa convidada, quero ir para «convite inválido» se o convite não existir ou já tiver sido usado, em vez de ficar presa no formulário (T20#1).
41. Como pessoa convidada, quero ver a confirmação «Convite aceite» na página de destino, mesmo depois de recarregar (T21#1).
42. Como pessoa convidada, quero recusar com uma confirmação que nomeia a aplicação (M26#1).
43. Como pessoa com sessão na conta errada, quero «Usar outra conta» como ação principal (T23#2).
44. Como administrador, quero convidar alguém com «Perfis» só ativo depois de escolher o departamento, e limpo quando o departamento muda (M21).

### Fluxo 4 · Utilizadores e perfis (T08, T09, M08–M10, M18–M25)

45. Como administrador, quero abrir o detalhe clicando no nome do utilizador (T08#1).
46. Como administrador, quero ver os convites pendentes com «Expira em», sem um «Pendente» repetido (T08#2).
47. Como administrador, quero «Copiar ligação do convite» e o toast «Ligação copiada» (T08#6).
48. Como administrador, quero «Desativar utilizador» no menu ⋯ do detalhe e não como primeiro botão (T09#1).
49. Como administrador, quero atribuir perfis num só diálogo, com os perfis já atribuídos marcados e bloqueados, gravação em lote e motivo opcional para a auditoria (M22, T09#2).
50. Como administrador, quero revogar um perfil com a consequência e o motivo, sem poder revogar o único superadministrador (T09#6).
51. Como administrador, quero eliminar um perfil escrevendo o código, mostrado num `code` copiável (M09).

### Fluxo 5 · Entrada e definições (T01–T07, T18, T19)

52. Como pessoa sem sessão, quero ver no carrossel do login o próprio catálogo de aplicações, legível sobre o fundo (T01#1).
53. Como utilizador, quero pesquisar no catálogo com «/» e ver o atalho anunciado (T03#3).
54. Como utilizador, quero que o perfil tenha a sua própria página de erro, com texto genérico (T04#1).
55. Como administrador, quero «Definições» com títulos sem «Gestão de» e o cartão «Personalização» só quando ela está ligada (T05).
56. Como administrador, quero reordenar aplicações com «Mover para cima / para baixo» no menu ⋯, como alternativa a arrastar (T07#9).
57. Como auditor, quero as ações da auditoria em PT («Sessão iniciada»), com o painel de filtros fechado e o resumo «Últimos 7 dias · sem filtros» (T18#1, T18#2).
58. Como administrador, quero ver o contraste de cada cor da marca enquanto edito, e não poder guardar abaixo de 3:1 (T19#1).
59. Como administrador, quero que a barra «Guardar» fixa nunca tape o último campo (T19#2).

## 5. Decisões de implementação

- **Primeiro fechar a atualização, depois os ecrãs.** O commit `a1ed608` já subiu os `@igrp/*` para `0.3.0-next.*` e o Next.js para 16. A Fase 0 fecha o que falta: TanStack v9, os resíduos de foco e de cor do v2, e os gates. As fases seguintes só começam com os gates verdes.
- **Nenhum componente local onde o DS tem um.** Cada componente da tabela 1.2 é apagado quando o último uso sai (TOASTS#7). Se faltar uma prop ao DS, abre-se um pedido no `shared/frontend/nextjs` (R29), sem copiar o componente.
- **Uma só confirmação.** Todas as confirmações passam a `IGRPAlertDialog`, com `confirmText` para eliminações graves (M03, M09, M28) e `reason` onde a auditoria precisa de motivo (M23, M25, revogar perfil).
- **Os textos vêm do catálogo.** Todo o texto novo ou alterado vai para `pt.json`, no namespace da feature. O texto exato é o do board. `en.json` e `fr.json` podem ficar parciais.
- **Os templates de página mandam na estrutura.** Listas usam `IGRPListPage`, detalhes `IGRPDetailPage` + `IGRPEntityHeader`, e definições `IGRPSettingsPage`. O `status` do template (`loading`/`error`/`empty`/`no-results`/`ready`) substitui a lógica local de estados.
- **Uma feature de cada vez, pela ordem dos fluxos do canvas.** Cada fluxo é um MR próprio no submódulo, para a revisão caber num MR.
- **A marca (Brand) continua a funcionar.** O DS v3 só emite `--primary` (e `--link` no escuro) a partir da marca, e cada valor tem de passar `igrpCheckEntityAccent`. Os tokens da camada da app (`app-tokens.ts`) têm de ser revistos contra esta regra (ver Questões em aberto).

## 6. Decisões de teste

- Um bom teste verifica o que a pessoa vê e faz (papel, nome acessível, texto do catálogo), não a estrutura interna do componente.
- A costura principal é o componente da feature com Testing Library em Vitest, como já existe em `src/__tests__/<domain>/`. Não se criam costuras novas.
- Cada fluxo acrescenta testes para os comportamentos novos do board: foco após ação, botão `aria-disabled` até o texto coincidir, contadores com plural, toasts com `id` fixo, e o estado de erro com «Tentar novamente».
- Os testes que partem com o DS v3 são corrigidos na Fase 0 sem mudar o seu sentido: erros duplicados no resumo do formulário (`getAllByText`), milhares agrupados («1.284») e a ARIA do filtro por faceta.
- `pnpm check:ui` continua bloqueante. `typecheck`, `test` e `lint` têm de ficar verdes no fim da Fase 0 e em cada fase seguinte, mesmo sendo consultivos no CI.
- Verificação visual: cada ecrã é comparado com o seu board a 1440 px e 375 px, em claro e escuro, em modo preview (`IGRP_PREVIEW_MODE=true`).

## 7. Fora de âmbito

- Alterações ao backend. Onde um board precisa de dados que a API não dá, o ecrã mostra o que existe e a lacuna fica registada (ver plan.md §6).
- Os 189 achados Médios/Baixos do DS e os candidatos P2/P3 marcados «fora de âmbito» a 05/11/2026.
- As traduções completas para `en` e `fr`.
- O modo mobile do `IGRPDataTable` (R27 aceita o estado por baixo do nome).
- As outras apps (process-management-ui, process-studio-ui, notifications-ui).

## 8. Questões em aberto

1. **Validação dos formulários.** O canvas (M02, M21) pede validação só no envio, com o foco no primeiro campo com erro. O `IGRPForm` v3 valida ao sair do campo e põe o foco no resumo de erros. Opções: (a) seguir o DS v3 e atualizar o board, ou (b) passar `validationMode="onSubmit"` em todos os formulários. O foco no resumo não se pode desligar.
2. **Tokens da marca.** Os tokens da camada da app na Personalização (T19) deixam de ter efeito se o DS só emitir `--primary`. É preciso confirmar se o editor perde campos ou se a app continua a emitir os seus próprios tokens.
3. **Campo do código OTP (T20).** O board desenha uma caixa por dígito (`InputOTP`). O DS v3 recomenda `IGRPOtpField`, que é um só campo numérico. Qual dos dois?
4. **Dados que a API pode não dar.** São quatro casos: o motivo de atribuição e de revogação que entra na auditoria (M22, T09#6), «quem usa a conta» antes de eliminar (M17), o catálogo PT das ações de auditoria (T18#1) e «Expira em» nos convites (T08#2). Cada caso tem de ser confirmado contra o cliente TS antes da sua fase.
