# Centro de Aplicações v3 — Validação

> **Caminhos**: `design/…` e `.interface-design/…` são relativos à raiz do workspace `igrp-horizon-workspace`, não a este repositório.

> **Acompanha**: [requirements.md](requirements.md), [plan.md](plan.md)

Lista de verificação por fase. Uma fase só fecha com todos os itens marcados.

## Fase 0 · DS v3

- [x] Todos os `@igrp/*` em `0.3.0-next.*` (commit `a1ed608`). Falta confirmar as versões no registo.
- [x] `@tanstack/react-table` em `9.3.1`. Os diálogos de seleção (perfis do utilizador, permissões do perfil) usam `useTable` com as features do v9.
- [x] As fontes Atkinson Hyperlegible Next e Mono estão carregadas (`src/lib/fonts.ts`).
- [ ] Só uma página resolve `/`.
- [x] `app-center.css` limpo: só os tokens e as classes da camada da app (T03#5). O `@theme` que repetia o DS, o `--ring` local, o `.focus-ring` local e as classes mortas saíram.
- [x] Não há `ring-ring`, `outline-ring` nem `var(--ring)` nos `.tsx` (`focus-visible:focus-ring`). O `outline-focus-ring/50` do `globals.css` é o da migração 114 e fica.
- [x] Não há `text-primary` em texto nem em ligações (`text-link`).
- [ ] `check:ui`, `typecheck`, `test` e `lint` estão verdes.
- [ ] A app abre em preview e com sessão real, sem erros na consola.
- [ ] A Personalização guarda e aplica uma marca válida.

## Fase 1 · Componentes partilhados

- [x] `confirmation-modal`, `dialog-delete`, `inline-error`, `loading`, `search-input`, `faceted-filter`, `copy-to-clipboard` e `unsaved-changes-bar` foram trocados pelo DS e apagados.
- [ ] Falta trocar `sensitive-value-disclosure`, `multi-select-field`, `chip-input`, `limited-textarea-field`, `file-upload-field`, `color-field`, `back-button`, `button-link(-tooltip)`, `not-found` e `selectable-data-table`.
- [ ] Não há `from "sonner"` no `src/`.
- [ ] As 13 pesquisas feitas à mão usam o componente do DS.
- [ ] Badges de estado, estados vazios, menus ⋯ e separadores entre rotas usam `IGRPStatusBadge`, `IGRPEmptyState`, `IGRPRowActions` e `IGRPTabs as="nav"`.

## Fases 2–6 · Por board

Para cada board do fluxo:

- [ ] Estrutura do template da tabela §1 do plan.md.
- [ ] Textos iguais aos do board, todos no catálogo `pt.json`.
- [ ] Estados vazio, sem resultados, a carregar e erro presentes e distintos.
- [ ] A 375 px não há scroll horizontal, o estado continua visível e os alvos têm 44 px.
- [ ] Em claro e escuro, o ecrã coincide com o board.
- [ ] `<title>` e breadcrumb em PT, com o nome da entidade.
- [ ] Um só `h1` e um só retorno.
- [ ] Os testes da §4 do plan.md estão escritos e verdes.
- [ ] Os achados do board estão marcados em `design/briefing/cobertura.md`.

## Fase 7 · Auditoria v3

- [ ] Auditoria a 1440 px e a 375 px, em claro e escuro, pelo método v2.
- [ ] Nenhum achado Crítico ou Alto em aberto.
- [ ] `matriz.md` regenerada, com o estado «código» confirmado.
