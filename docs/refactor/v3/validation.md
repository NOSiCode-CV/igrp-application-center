# Centro de Aplicações v3 — Critérios de aceitação

> **Acompanha**: [requirements.md](requirements.md), [plan.md](plan.md)
> **Uso**: cada subprojeto (requirements.md §7) só fecha com todos os seus critérios marcados. O plano de cada subprojeto transforma estes critérios em testes e em passos de verificação; o revisor do MR verifica-os.
> **Caminhos**: `design/…` são relativos à raiz do workspace `igrp-horizon-workspace`.

## Em todos os subprojetos

- [ ] `pnpm check:ui`, `pnpm typecheck`, `pnpm test` e `pnpm lint` verdes, com a saída colada no MR (no SP0, só os 16 testes da marca podem falhar).
- [x] `pnpm lint` não deixou mudanças em `docs/`, `README.md` nem `CLAUDE.md`.
- [ ] A app abre em pré-visualização (`IGRP_PREVIEW_MODE=true`) e com sessão real, sem erros na consola.
- [x] Nenhum texto do utilizador escrito no código; todo em `pt.json`.
- [x] Nenhum componente local novo que repita um do DS; cada contorno tem `shortcut:`.
- [ ] Commits só no ramo do subprojeto (D7), com MR para `refactor/app-center-v3`.

> Verificação de 2026-12-15 (depois do SP7). Passam: `check:ui` (0 violações), `typecheck`, `test` (187 ficheiros, 1233 testes), `lint` (`biome check --write` só formatou `accounts-tabs.test.tsx`, nada em `docs/`), `lint:i18n` (sem textos no código; en, fr e pt a 100 %). Ficam em aberto: (1) não há MR onde colar a saída; (2) com sessão real, 72 erros 404 na consola, um por página, do avatar do cabeçalho (V3-03), e a pré-visualização não foi aberta; (3) a paginação do separador Auditoria do utilizador e o «selecionar todos» da matriz menus × papéis repetem o DS sem `shortcut:` (V3-12, V3-13), e o `ReportPager` da auditoria explica-se num comentário sem `shortcut:`; (4) SP3, SP4 e SP7 foram integrados sem MR.

## SP0 · Fechar a atualização

- [x] `@igrp/*` em `0.3.0-next.*` (`a1ed608`).
- [x] `@tanstack/react-table` em `9.3.1` (`b1c7819`).
- [x] Fontes Atkinson Hyperlegible Next e Mono (`src/lib/fonts.ts`).
- [x] Uma só página resolve `/` (`46d970b`).
- [x] Sem `ring-ring`, `outline-ring` nem `var(--ring)` nos `.tsx`; sem `text-primary` em texto (`b1c7819`).
- [x] `app-center.css` só com a camada da app (T03#5).
- [x] `CLAUDE.md` e `AGENTS.md` descrevem a app, não o template, e todos os ficheiros que citam existem (D5) (`bb276af`, `6cbcaea`).
- [x] Testes do `middleware` reescritos contra `proxy.ts`, ou apagados com o motivo no commit. (`3ba3cac`, `8ed6e8a`)
- [x] Os 22 testes que partiram com o `a1ed608` passam (login, logout, `auth-instance`, `i18n/actions`, `catalogs`). (`93e04ba`, `1c1b313`)
- [x] Um só `vitest.config`. (`0196599`)
- [x] D1 aplicada a todos os `IGRPForm`. (`caffef5`)
- [x] A pré-visualização abre sem ciclo de redirecionamento (`/`, `/settings/users`, `/login` → `/`). Os ecrãs com dados mostram o erro da API (401 ao token stub), porque a app não tem dados simulados; a consola regista esses 401.

## SP-Marca · Personalização

- [x] O editor edita só o que D2 decidir; os 16 testes da marca passam (`162f27c`, suite verde em `608916a`, `2e4fb3f`).
- [x] Uma marca guardada antes desta mudança abre sem erro e diz o que deixou de se aplicar (`346124c`).
- [x] Contraste calculado ao editar: ≥ 4,5:1 passa, 3:1–4,5:1 avisa, < 3:1 bloqueia «Guardar» (T19#1) (`4c426be`, `a7e1fa9`, `067dc0d`).
- [x] A barra fixa nunca tapa o último campo nem o foco (T19#2) (`608916a`). Confirmado no browser em 2026-12-08, com sessão: a 1280×600 e a 375×700, nos separadores Cores e Logótipos, nenhum campo com foco fica tapado. O DS 0.3.0-next.1 mantém os 2 botões juntos a 375 px.
- [x] `IGRPInputColor` e `IGRPInputFile` no lugar dos campos locais (T19#3) (`067dc0d`, `fbf426b`, `86dbb69`, `176fa6d`, `a3b5107`).

## SP1 · Componentes partilhados

- [x] `confirmation-modal`, `dialog-delete`, `inline-error`, `loading`, `search-input`, `faceted-filter`, `copy-to-clipboard` e `unsaved-changes-bar` apagados (`b1c7819`).
- [x] Os componentes de [plan.md](plan.md) §2 marcados SP1 trocados e apagados (`7797d9b`, `8db3fae`, `afca701`, `43192d0`, `fdcd44f`, `13c7523`, `6cab500`; código morto em `1f402f1`).
- [x] As 13 pesquisas feitas à mão usam o componente do DS (S18) (`3d7421a`, `afca701`, `3e8307c`; regra `check:ui`).
- [x] Estado de entidade só com `IGRPStatusBadge` (`7797d9b`); vazios com `IGRPEmptyState` (`8db3fae`); menus ⋯ com `IGRPRowActions` e o nome da linha no rótulo (R23) (`43192d0`, `34b2e73`).
- [x] Separadores entre rotas com `IGRPTabs as="nav"` e `aria-current="page"`, sem `role="tab"` (`7f23f9a`, `8811ca2`). Confirmado no browser em 2026-12-08, com sessão: contas e detalhe de utilizador. O foco fica no link ativado (I4): o DS 0.3.0-next.1 esquece o clique quando a rota muda, e a app deixou de remontar os separadores com `key`. Teste: `accounts-tabs.test.tsx` → «keeps focus on the activated link».
- [x] Nenhum `from "sonner"`; cada ação que pode falhar passa um `id` fixo ao toast (`56506c9`, `428e6c6`, `97cac18`).
- [x] Chaves de i18n sem uso apagadas dos três catálogos (`1f402f1` e a segunda varredura de chaves em `e223bce`).

## SP2 a SP6 · Por board

Para cada board do subprojeto:

- [x] Estrutura do template indicado em [plan.md](plan.md) §1. SP2 (T12–T17, M12–M17), com desvios: as listas ficam no layout partilhado das contas em vez de `IGRPListPage`; o «Continuar» do wizard (T16) não pode ficar desativado (`footer.next` do `IGRPWizard` não tem `disabled`), por isso aparece um alerta; o título do passo é o `h2` do DS e o `IGRPCombobox` descarta os `aria-*` (usa-se etiqueta `sr-only`).
- [x] Textos e comportamento iguais aos do board, salvo onde D1 ou D3 mandam seguir o DS (diferença registada no MR). SP2: no diálogo de rodar o segredo (M14), a lista de consequências fica por baixo de uma descrição de uma só frase, em vez de dentro dela (`<ul>` dentro de `<p>` é DOM inválido).
- [x] Estados vazio, sem resultados, a carregar e erro presentes e distintos; o carregamento tem `role="status"` (R14).
- [ ] A 375 px: sem scroll horizontal, estado visível, alvos de 44 px, ação primária em cima nos diálogos.
- [ ] Em claro e escuro, o ecrã coincide com o board.
- [x] `<title>` «{página} · Centro de Aplicações»; breadcrumb em PT com o nome da entidade, nunca um código ou UUID (R25, R28).
- [x] Um só `h1` e um só retorno nos detalhes (R24).
- [x] Cada linha do «Foco de revisão» do subprojeto tem um teste. SP2: as 7 linhas de [plan SP2](plans/2026-12-08-sp2-oauth-contas-servico.md) têm teste; a da rotação do segredo (linha 5) está em `oauth-client-rotate-secret-dialog.test.tsx` («shows the new secret once…», «asks before closing an unconfirmed secret»), com nomes diferentes dos do plano.
- [x] Os achados do board marcados «código» em `design/briefing/cobertura.md`.
> Verificação de 2026-12-15, com as 88 medições do SP7. Passam: um só `h1` visível em todas as rotas; breadcrumb em PT com o nome da entidade, sem UUID; um só retorno nos detalhes (`back` do `IGRPDetailPage` ou `IGRPFormPage`). Ficam em aberto: o carregamento do Início (`(home)/loading.tsx`) não tem `role="status"` (R14); a 375 px há 28 px de scroll no detalhe do cliente (V3-04) e alvos abaixo de 44 px em todas as rotas (V3-01, V3-02); o `<title>` do Início não tem nome de página e o da Auditoria não bate com o `h1` (V3-07); a comparação com o board em claro e escuro não foi feita; 15 Médias da app estão por verificar em `cobertura.md`. A Personalização não foi medida: sem a flag da marca a rota dá 404, como pede a spec §7.4.
> Correções de 2026-12-15 (ramo `refactor/app-center-v3-sp7-correcoes`): `role="status"` com rótulo no carregamento do Início, da lista de aplicações e do detalhe do utilizador; sem scroll horizontal no detalhe do cliente a 375 px (365 px medidos); nomes nas linhas das contas e nos cartões de aplicação com 44 px de alvo; `<title>` «Início · …» e «Auditoria · …» iguais ao `h1`; avatar do cabeçalho resolvido por `getFileUrl` (0 erros na consola com sessão real); paginação do utilizador com o `Button` do DS, «selecionar todos» com a `Checkbox` do DS e o nome do papel; anel de foco do DS nos botões feitos à mão. Continuam em aberto: alvos abaixo de 44 px no cabeçalho do framework («PT», tema, «Definições», breadcrumb) e nos separadores do DS (40 px), que pedem um release do next-ui e do DS; estados vazio e erro por rever ecrã a ecrã; pré-visualização por abrir; comparação com o board; 15 Médias por verificar.
> Validação de 2026-12-15 (ramo `refactor/app-center-v3-sp7-validacao`). Estados: 11 defeitos corrigidos (erro mostrado como vazio em 9 ecrãs, `role="status"` em 5 `loading.tsx`, «sem resultados» igual ao vazio em 4 sítios, e os Metadados do utilizador, que gravavam `{}` quando o pedido falhava); 1253 testes verdes. As 15 Médias por verificar estão confirmadas no código (T23#5 corrigido agora). Pré-visualização: as páginas abrem com «Indisponível no modo de pré-visualização» em vez de «Não autorizado»; ficam 25 erros na consola dos segmentos que carregam dados no servidor, e só desaparecem com dados de exemplo por ecrã. Boards: comparados por código em `design/briefing/boards-vs-app-sp7.md`; SP4 coincide, SP2 e SP3 têm muitas diferenças por registar ou corrigir, e o [x] dos textos do SP2 precisa de revisão.

> SP3 (T10, O1, M02–M07; integrado em `refactor/app-center-v3` em 231bbc5, sem MR): as 7 linhas do «Foco de revisão» do [plan SP3](plans/2026-12-09-sp3-departamentos.md) têm teste; 173 ficheiros e 1128 testes verdes; `typecheck`, `check:ui`, `lint:i18n` e `biome ci` limpos. Verificado com sessão real: 1440 px e 375 px (um só painel, sem scroll horizontal), um só `h1` visível, diálogo de menu a 560 px. Por verificar: o tema escuro, os textos EN e FR no ecrã, e os achados marcados «código» em `cobertura.md`. Desvios: a árvore é `treegrid` (linhas `row`, do DS); `required` nativo fica com `noValidate`; o motivo do `IGRPAssignmentList` não chega à API (`shortcut:`), e o Escape descarta seleções por guardar sem aviso (precisa de `onDirtyChange` no DS).
>
> SP3 alinhado com os boards (2026-12-15, ramo `refactor/app-center-v3-sp3-boards`, depois de `design/briefing/boards-vs-app-sp7.md`). Coincidem agora: T10 cabeçalho «Departamentos» com a descrição do board e «Novo departamento» como ação principal; detalhe «Código {CODE} · em {pai} · {descrição ou «Sem descrição»}»; «Novo subdepartamento» e menu ⋯ (Editar, Gerir aplicações, Eliminar…); separadores Perfis (n), Permissões, Aplicações (n), Menus, com o novo separador «Aplicações»; toasts das permissões; texto do erro da página; vazio único com os textos do board. O1: abaixo de 640 px o gatilho ocupa a largura e mostra o departamento atual, e o painel é a gaveta inferior do `IGRPResponsivePanel` a 78 % da altura. M02/M03: dicas do código, «Descrição (opcional)», sem «Departamento pai» (o título já nomeia o pai); eliminar com «Eliminar «{nome}»?», «Eliminar departamento» e «Também são eliminados:» (subdepartamentos com nomes, perfis com contagem). M04/M05: títulos «Aplicações de {dept}» / «Menus de {dept}», descrições e erro em duas linhas. M06/M07: dica do URL, títulos «Eliminar o menu «X»?», descrições dos toasts, «Ver menu» no toast de criação, erro de gravação do board. Desvios mantidos: «Estado» fica no editar (é o único sítio para desativar um departamento); o gatilho «Departamentos» continua a 1024 px ou mais, porque o painel inline do DS tem sempre botão de fechar e sem gatilho não reabre; o menu ⋯ lê «Ações para {dept}» (texto do `IGRPRowActions`, D1/D3), não «Mais ações para»; «Guardar aplicações» e «4 de 7 adicionadas» são os textos do `IGRPAssignmentList`; o seletor «Aplicação» fica no M05 (os menus são por aplicação na API); os menus continuam a criar-se na aplicação, não no separador Menus do departamento, por isso a descrição «Aparece na navegação dos perfis de {dept}.» não se aplica e o texto de eliminar diz «da aplicação» em vez de «dos 3 perfis de {dept}»; os toasts de erro de menus e permissões já não mostram a mensagem do servidor (o board fixa o texto). Lacunas de dados (D6): o `RoleDTO` não traz o número de utilizadores, por isso a coluna «Utilizadores» do separador Perfis não existe (fica «Estado») e a árvore não mostra contagens por departamento; o «Também são eliminados» conta só os perfis do próprio departamento, não os dos subdepartamentos (`shortcut:` no código).
>
> SP4 (T20–T23, M21, M26; integrado em `refactor/app-center-v3` em 563d1d0, sem MR): as 7 linhas do «Foco de revisão» do [plan SP4](plans/2026-12-09-sp4-convites.md) têm teste; 1155 testes verdes; `typecheck`, `check:ui`, `lint:i18n` e `biome ci` limpos. Verificado em pré-visualização: «Convite por aceitar» sem email, token falso → «Este convite não é válido» com um só `h1` focado. Por verificar: o toast «Convite aceite» e o M21 no ecrã (a home dá 401 em pré-visualização), 375 px, tema escuro, EN e FR, e `cobertura.md`. Desvios: o código usa o `IGRPOtpField` com os textos do DS (D3); os passos aparecem como «Etapa n de m»; o passo do código não mostra os passos; um departamento sem perfis não pode receber convites (perfis obrigatórios).
>
> SP2: a verificação visual a 1440 px e a 375 px em pré-visualização não foi feita. Em pré-visualização todas as chamadas à API devolvem 401 e o layout da home mostra «Não autorizado»; os ecrãs com dados precisam de uma sessão iniciada.
>
> SP2 segundo os boards (2026-12-15, ramo `refactor/app-center-v3-sp2-boards`; o revisor decidiu corrigir o código). Coincidem agora: T12 (título «Contas e serviços» e descrição por separador, colunas Cliente, Tipo, Tipos de concessão, Estado, contador «n clientes», vazio e «Registar cliente»); T13 («Tipo de cliente» em cartões, «Tipo de concessão (grant type)» fixo para Máquina, «Âmbitos (scopes)», Máquina começa com `igrp.api.read`, resumo «Corrija n campos…», «Abrir cliente»); T14 (detalhe só de leitura com «Configuração», «Segredo do cliente», URIs e «Editar»; «Rodar segredo»; «Voltar a Clientes OAuth»); T15 («Criar conta de serviço», coluna «Conta de serviço», sem «Aplicação»); T16 (passos Dados da conta → Cliente OAuth → Perfis e permissões, «Anterior», descrição de «Registar um novo cliente», erro de carga do board, «Âmbito inicial» `igrp.api.read`); T17 («Editar perfis» no cabeçalho, sem «Zona de perigo»); M12–M17 (títulos com o nome, textos do board, confirmação do M17 pelo ID do cliente); M14/M15 («Gerar um novo segredo para «X»?», «Guarde o segredo do cliente», «Segredo do cliente», «Já guardei o segredo», dica das partilhas de ecrã, saída que nomeia o cliente); M22 das contas (título «Atribuir perfis a {nome}», perfis pelo nome). Testes: `oauth-client-create`, `-detail`, `-list`, `-rotate-secret-dialog`, `service-account-wizard*`, `wizard-state`, `role-picker-dialog`.
> Desvios (DS manda, D1/D3): Desativar e Eliminar dos detalhes estão no menu ⋯ do `IGRPEntityHeader` (o DS põe aí as ações destrutivas), e esse menu não mostra o `disabledReason`, por isso o detalhe do cliente diz «Não foi possível verificar…» por cima; o diálogo de saída usa o título e os botões do `useIGRPLeaveGuard` («Sair sem guardar?»), só a descrição é a do board; «A desativar…» é o carregamento do `IGRPAlertDialog`; o resumo de erros do T13 é um `Alert` do DS sem ligações por campo (o `IGRPFormErrorSummary` só existe dentro do `IGRPForm`); «Editar perfis» leva à secção de perfis (`#sa-roles`) em vez de abrir o M22. Ficam por decisão: o formulário T13 mantém ID do cliente, Descrição, Aplicação e Duração dos tokens (a API exige `clientId`; os outros já existiam), e o wizard T16 mantém o formulário completo do cliente novo; o filtro por aplicação fica na lista T12; o M17 mantém o botão «Eliminar conta e cliente» quando a caixa está marcada.
> Falta de dados (D6, pedido à API): tipo Público (a API não regista clientes sem segredo; só Confidencial e Máquina); validade do segredo («Expira em n dias», «Expirado») e coluna «Segredo» do T12; «Último uso» e «Estado» do segredo no T14; «Em uso: n integrações…» do M17; validade e motivo no M22 das contas (a API recebe só ids de perfis). Risco: `igrp.api.read` vem do board; se o servidor não conhecer este scope, o cliente de máquina fica registado mas sem acesso, e o administrador tem de o trocar.

## SP7 · Auditoria v3

- [x] Auditoria a 1440 px e a 375 px, em claro e escuro, pelo método v2.
- [x] Nenhum achado Crítico ou Alto em aberto.
- [x] `matriz.md` regenerada, com o estado «código» confirmado.

> SP7 (2026-12-15, fechado): 88 medições com sessão real (22 rotas × 1440/375 px × claro/escuro) com `design/tools/auditar-app.js`; contraste sem falhas. Estado «código» em `estado.json` para os 45 Crítico/Alto: 45 confirmados. Os 8 do DS que estavam em aberto (D10#3, D34#2, D35#2, D35#3, D38#1, D38#2, DS1, DS11) foram corrigidos no DS 0.3.0-next.2 (next e next-ui 0.3.0-next.5), que a app já usa (`14c4817`); `gerar-matriz.js` passa. Achados novos: 4 Médias, 5 Baixas e 1 por confirmar, sem Crítico/Alto (`design/briefing/cobertura.md` § SP7). `/impeccable audit` nos 8 fluxos: 16/20, sem Crítico/Alto; achados V3-11 a V3-17 (3 Médias, 4 Baixas) no mesmo § do `cobertura.md`.
