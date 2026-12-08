# Pesquisa do header: estado, referências e proposta

> Estado: escolhida a opção A (2026-12-08), feita em `shared/frontend/nextjs` (ramo `refactor/ds-v3`), ainda sem commit nem versão publicada. A opção B não foi escolhida. Data: 2026-12-08.
> Código em causa: `@igrp/framework-next-ui` 0.3.0-next.1, `src/templates/command-search.tsx` e `src/i18n/strings.ts` (ramo `refactor/ds-v3` de `shared/frontend/nextjs`).
> Fontes externas completas: ver a secção 6.

## 1. Resposta curta

Recomendo duas mudanças separadas:

1. **No framework (todas as apps):** o botão passa a ter o tamanho dos outros controlos do header, a largura do conteúdo e o atalho do DS (`Kbd`). O atalho esconde-se antes de ser cortado. O nome acessível passa a dizer o atalho.
2. **Na app (decisão de produto):** a paleta pesquisa hoje só 4 páginas do menu, o mesmo que «Pesquisar menus…» na barra lateral. Para valer o lugar no header, deve pesquisar também aplicações e secções das definições. Se não, é melhor tirar uma das duas pesquisas.

## 2. O que existe hoje (medido no browser, com sessão)

| Largura | Botão | Problema |
|---|---|---|
| < 640 px | Só a lupa, 40 × 44 px, com borda | Os ícones vizinhos não têm borda; a lupa destaca-se sem razão. |
| 640–1023 px | 160 × 44 px, texto 16 px | O conteúdo precisa de 168 px: o «K» sai da borda. |
| ≥ 1024 px | 208 × 44 px | Cabe, mas continua mais alto e com letra maior que os vizinhos. |

Outros problemas no botão:

- `size="lg"` dá 44 px de altura e texto 16 px. Os outros controlos do header têm 24–40 px e texto 14 px.
- O atalho é um `<kbd>` feito à mão: «Ctrl» a 12 px e «K» a 10 px. O DS já tem `Kbd` e `KbdGroup`.
- A lupa passa de 16 px para 12 px a partir de 640 px.
- O nome acessível é «Pesquisar...CtrlK»: junta as teclas sem espaço. Não tem `aria-haspopup="dialog"` nem `aria-keyshortcuts`.
- Os textos usam «...» (três pontos). O canvas usa «…» (S10).

Problemas na paleta:

- Conteúdo: 4 páginas do menu (Página Inicial, Gestão de Aplicações, Gestão de Utilizadores, Gestão de Acessos). A barra lateral já pesquisa o mesmo («Pesquisar menus…»).
- O commit `a1ed608` (alinhamento ao template v3) apagou a pesquisa própria da app (`app-search.tsx`, `header-search.ts`). O botão do framework ficou, com os comandos por omissão.
- Texto do campo «Digite um comando ou pesquisa...»: «Digite» é português do Brasil. Em PT-PT: «Escreva».
- A lista tem o nome acessível «Suggestions», em inglês (texto por omissão do DS).

O canvas v3 não desenha o header da app. As regras próximas são: «Pesquisar…» em toda a app (S10) e o atalho «/» na pesquisa do catálogo da home, anunciado com `aria-keyshortcuts` (T03#3).

## 3. O que fazem as referências

| Padrão | Quem usa |
|---|---|
| Botão com ar de campo + teclas do atalho, abre um diálogo | Algolia DocSearch, docs do shadcn/ui |
| Só ícone, que abre um campo ou um ecrã de pesquisa | Carbon (UI shell), Fluent em ecrãs pequenos, Material 3 (search view), DocSearch ≤ 768 px |
| Só atalho, configurável | Paleta do GitHub |

Pontos com fonte:

1. **Forma:** botão com ar de campo nos ecrãs largos; só ícone quando o campo já não cabe. Não usar um `<input>` real se a pesquisa abre um diálogo (DocSearch, Fluent, M3).
2. **Largura:** a largura segue o conteúdo. DocSearch não tem largura fixa e, a ≤ 768 px, esconde o texto e as teclas de uma vez. Nenhuma referência mostra um atalho cortado. O shadcn usa 160 px fixos, mas o botão dele não tem atalho. WCAG 1.4.12: o texto não pode ser cortado quando o espaçamento cresce.
3. **Atalho:** uma tecla por `<kbd>`; «⌘ K» em Apple, «Ctrl K» nos outros sistemas; escondido nos ecrãs estreitos; repetido em `aria-keyshortcuts` e no nome acessível (DocSearch: `aria-label="Search (⌘+k)"`).
4. **Tamanho:** o Carbon pede tamanhos iguais no mesmo layout (24/32/40/48 px). Nenhuma fonte apoia um botão mais alto e com letra maior que os vizinhos. Os 24 px da WCAG 2.5.8 são o mínimo.
5. **Nome acessível:** começa pelo texto visível (WCAG 2.5.3), por exemplo «Pesquisar (Ctrl+K)». Com `aria-haspopup="dialog"`. A paleta é um diálogo modal com um combobox (APG).
6. **Atalhos de uma só tecla** (como «/»): a WCAG 2.1.4 exige que se possam desligar ou que só funcionem com foco. Ctrl/⌘+K está isento porque usa uma tecla modificadora.

## 4. Opções

### A · Corrigir o botão no framework (recomendada, para todas as apps)

```
< 640 px      [🔍]                       ícone, sem borda, como os vizinhos
640–1023 px   [🔍 Ctrl K]                 lupa e atalho, sem texto, tooltip «Pesquisar»
≥ 1024 px     [🔍 Pesquisar…   Ctrl K]    lupa, texto e atalho do DS
```

1. Usar `size="default"` (altura dos controlos, texto 14 px), em vez de `lg`.
2. Tirar `sm:w-40` e `lg:w-52`; a largura segue o conteúdo. A partir de 1024 px, mínimo de 208 px (`lg:min-w-52`). Entre 640 e 1023 px, cerca de 100 px.
3. Trocar o `<kbd>` feito à mão por `KbdGroup` + `Kbd` do DS («Ctrl» e «K» em teclas separadas, mesmo tamanho). Mostrar a partir de 640 px; esconder abaixo.
4. Entre 640 e 1023 px, sem texto: tooltip «Pesquisar» ao passar o rato e com foco.
5. Lupa sempre a 16 px; `gap-2` em vez de `sm:mr-1`.
6. Abaixo de 640 px, variante `ghost` como os outros ícones do header.
7. `aria-label` «Pesquisar (Ctrl+K)» ou «Pesquisar (⌘+K)»; `aria-haspopup="dialog"`; `aria-keyshortcuts="Control+K"` ou `"Meta+K"`; `aria-hidden` nas teclas visíveis.
8. Textos PT-PT: «Pesquisar…», «Escreva um comando ou pesquise…». Pedir ao DS o nome traduzido da lista (hoje «Suggestions»).

Custo: 2 ficheiros do framework, testes do botão, nova versão `next`, atualização da dependência nas apps.

### B · Dar conteúdo útil à paleta (na app, decisão de produto)

A paleta só se justifica se pesquisar mais do que o menu lateral. Conteúdo possível para o Centro de Aplicações:

- Aplicações a que a pessoa tem acesso (abrir a app).
- Secções das definições: Utilizadores, Departamentos, Aplicações, Contas e Serviços, Auditoria, Personalização.
- Acedidas recentemente, quando o campo está vazio.

O framework já aceita `commands` (lista ou promessa). A app tinha este código antes do `a1ed608`.

Se não houver conteúdo próprio, uma pesquisa sobra: tirar o botão do header (`showSearch: false`) ou tirar «Pesquisar menus…» da barra lateral (`showMenuSearch: false`).

### C · Só ícone em todas as larguras (não recomendada)

É o padrão do Carbon e poupa espaço num header com 9 controlos. Perde-se a descoberta: a pessoa não vê a palavra «Pesquisar» nem o atalho.

## 5. Problemas vizinhos do header (fora desta proposta)

- «Definições» tem uma área de toque de 16 × 16 px; a WCAG 2.5.8 pede 24 × 24 px.
- Idioma e tema têm 24 × 24 px: cumprem o mínimo, mas ficam abaixo dos 32–40 px dos outros controlos.
- O breadcrumb mostra os segmentos do URL em inglês («Settings», «Users») e o UUID no detalhe; a app não passa `breadcrumbRouteLabels`.

## 6. Fontes

Pesquisa completa, com uma fonte por afirmação e o que ficou por verificar: `C:\Users\NOSi\AppData\Local\Temp\claude\s\915144324274\scratchpad\header-search-research.md`. Principais:

- Algolia DocSearch, botão e CSS: https://github.com/algolia/docsearch (`DocSearchButton.tsx`, `button.css`)
- shadcn/ui, menu de comandos das docs: https://github.com/shadcn-ui/ui (`apps/v4/components/command-menu.tsx`)
- Carbon, pesquisa e UI shell: https://carbondesignsystem.com/components/search/usage/ e https://carbondesignsystem.com/components/UI-shell-header/usage/
- Material 3, Search: https://github.com/material-components/material-components-android/blob/master/docs/components/Search.md
- WCAG 2.2: 1.4.12, 2.1.4, 2.5.3, 2.5.8 (https://www.w3.org/WAI/WCAG22/Understanding/)
- GitHub, paleta e atalhos: https://docs.github.com/en/get-started/accessibility/github-command-palette

Não verificado: os valores numéricos do M3, a página da Apple HIG e o aspeto real do header do GitHub, Stripe, Slack, Jira e Vercel (só a documentação). Esconder as teclas do leitor de ecrã é uma inferência, não uma regra escrita.
