# Centro de Aplicações v3 — Documento de entrada

> **Para quem**: (1) o revisor humano, que aprova ou rejeita este documento; (2) depois, o agente que o lê com `superpowers:brainstorming` e escreve, para cada subprojeto, a sua spec e o seu plano com `superpowers:writing-plans`, executado com `superpowers:subagent-driven-development`.
> **Estado**: aprovado a 03/12/2026 (D1–D5 com a opção recomendada; D7 decidida; D6 por confirmar com a equipa da API)
> **Módulo**: `access-management/frontend/application-center`, branch `refactor/app-center-v3`
> **Documentos**: este (o quê e o porquê, decisões, subprojetos) · [plan.md](plan.md) (referência de desenho: ecrã → componentes, pedidos ao DS, lacunas de dados) · [validation.md](validation.md) (critérios de aceitação por subprojeto)
> **Fontes de design**: canvas «Application Center v3» https://claude.ai/artifact/9VDxW69BXZYWatCpcRcxN3 (32 boards + página «Rastreabilidade»); `.interface-design/system.md` (regras R01–R48); `design/briefing/matriz.md` e `design/briefing/cobertura.md`; `design/plano-implementacao.md` (Fase 7)
> **Caminhos**: `design/…` e `.interface-design/…` são relativos à raiz do workspace `igrp-horizon-workspace`, não a este repositório.

---

## 1. Intenção

O Centro de Aplicações é a porta de entrada da plataforma iGRP: os funcionários abrem as aplicações a que têm acesso, e os administradores gerem esse acesso (`PRODUCT.md`). A ronda de design v3 auditou a versão atual, encontrou mais de 300 problemas e desenhou a correção de cada um no canvas. Esse trabalho só existe no desenho.

Este documento traz o design v3 para o código. A pessoa deve ver na app o que o canvas mostra: o mesmo componente faz sempre o mesmo, os erros dizem o que fazer, nada se perde a 375 px, e o texto é PT-PT claro.

**Porquê agora.** O DS v3 (Horizon, Atlântico) está publicado com a tag `next` (`0.3.0-next.*`) e a app já foi alinhada com o template v3. Falta o trabalho que só a app pode fazer: os ecrãs.

**Sucesso.** Cada achado que um board resolve fica resolvido no código e é confirmado por uma auditoria v3 feita pelo mesmo método das auditorias v2.

## 2. Objetivos, não-objetivos, anti-objetivos

**Objetivos**
1. A app usa só componentes do DS v3 onde o DS tem um. Os componentes locais repetidos são apagados.
2. Cada ecrã segue o seu board: estrutura, textos, estados (vazio, sem resultados, a carregar, erro) e comportamento a 375 px, em claro e escuro.
3. Os gates `check:ui`, `typecheck`, `test` e `lint` ficam verdes e assim se mantêm em cada subprojeto.

**Não-objetivos**
- Alterar o backend ou o cliente TS (`@igrp/platform-access-management-client-ts`).
- Traduções completas para `en` e `fr` (podem ficar parciais).
- Os 189 achados Médios/Baixos do DS e os candidatos P2/P3 marcados «fora de âmbito» a 05/11/2026.
- O modo mobile do `IGRPDataTable` (R27 aceita o estado por baixo do nome).
- As outras apps (process-management-ui, process-studio-ui, notifications-ui).

**Anti-objetivos** (falha mesmo que funcione)
- Um wrapper ou uma cópia local de um componente do DS para contornar uma prop em falta. Pede-se ao DS (R29); o contorno temporário leva um comentário `shortcut:`.
- Um ecrã que inventa um dado que a API não dá (contadores, motivos, datas).
- Texto do utilizador escrito no código em vez de vir de `src/i18n/messages/pt.json`.
- Perder o modo de pré-visualização: com `IGRP_PREVIEW_MODE=true` ou `AUTH_PROVIDER=none` a app tem de abrir.
- Mexer em `development`, `staging` ou `production` sem pedido explícito do developer.

## 3. Estado atual (03/12/2026)

### 3.1 Feito

| Commit | O que fez |
|---|---|
| `a1ed608` (developer) | Alinhou a casca com o template v3: `@igrp/*` em `0.3.0-next.*`, Next 16.4.6, `middleware.ts` → `proxy.ts`, fontes Atkinson Hyperlegible, tokens do DS, login/logout novos. |
| `46d970b` (developer) | Resolveu o conflito da rota `/` (a página do template passou a `_page.tsx`). |
| `b1c7819` | TanStack Table 9.3.1; foco v2 → `focus-visible:focus-ring`; `text-primary` → `text-link`; `app-center.css` reduzido à camada da app (T03#5); `ConfirmDialog` e `IGRPDialogDelete` → `IGRPAlertDialog` (confirmação escrita, desativar em tom neutro, erro dentro do diálogo); `InlineError`, `AppCenterLoading`, `SearchInput`, `FacetedFilter`, `CopyToClipboard` e `UnsavedChangesBar` → DS, e os locais apagados. |

### 3.2 Gates (último registo, 03/12/2026)

| Gate | Estado |
|---|---|
| `check:ui` | Verde (0 violações). |
| `typecheck` | 2 erros: os testes de `src/__tests__/middleware/` importam `@/middleware`, que já não existe. |
| `lint` | Verde. |
| `test` | 850 passam, 38 falham em 10 ficheiros. 22 vêm do `a1ed608` (login 5, logout 12, `auth-instance` 2, `i18n/actions` 2, `catalogs` 1 — «Proxy» em inglês no `pt.json`) e os 2 ficheiros de `middleware` não arrancam. 16 vêm da marca (`branding/catalog` 6, `branding-screen` 9, `branding-schemas` 1): o DS v3 só emite `--primary` e `--link`. |

### 3.3 Por fazer, encontrado na revisão

- `CLAUDE.md` e `AGENTS.md` da app foram substituídos pelos do template. Hoje dizem «You are working inside templates/demo-v1» e mandam ler `.agents/rules/ui.md` e `.agents/rules/permissions.md`, que não existem na app. As regras próprias (gates, arquitetura, domínios, i18n) perderam-se. **Qualquer agente que trabalhe na app lê instruções erradas até isto ser corrigido.**
- Há dois `vitest.config` (`.ts` com jsdom e o `.mts` do template com `node`). O Vitest usa o `.ts`; o `.mts` é ruído.
- Componentes locais ainda por trocar (lista em [plan.md](plan.md) §2).

## 4. Restrições globais

Valem para todos os subprojetos. O plano de cada um copia-as para «Global Constraints».

- Pacotes: `@igrp/*` em `0.3.0-next.*` (tag `next`); `@tanstack/react-table` `9.3.1`; Next.js `16.4.6`; React `19.3.1`; Node `>=24.22.2`; `pnpm` `12.15.0`.
- UI só de `@igrp/igrp-framework-react-design-system`: Horizon (`IGRP*`) primeiro, primitiva só se não houver Horizon. Tokens só de `/tokens`. Nunca `npx shadcn add`.
- Regras de design: `.interface-design/system.md` R01–R48; voz PT-PT (R32): sentence case, «Guardar», nunca «Salvar», sem «Você».
- Texto do utilizador em `src/i18n/messages/pt.json`, no namespace da feature; mensagens com plural incluem `=0`.
- Tipos de tabela importados do DS (`ColumnDef`, `Column`, `RowSelectionState`), nunca de `@tanstack/react-table`, exceto nos diálogos de seleção que usam `useTable` diretamente.
- Foco: `focus-visible:focus-ring`; texto de ligação: `text-link`; nunca `ring-ring`, `text-primary` em texto, `space-x/y-*`, cores literais (o `check:ui` bloqueia).
- Formatação: Biome (`pnpm lint` altera ficheiros; não deve tocar em `docs/`, `README.md` nem `CLAUDE.md`).
- O modo de pré-visualização (`IGRP_PREVIEW_MODE=true`, `AUTH_PROVIDER=none`) tem de funcionar em todo o ecrã alterado.
- Git: o código só no submódulo; o ramo de cada subprojeto segue D7; nenhum MR para `development` sem pedido; sem bump do ponteiro na raiz sem pedido. As marcas em `design/briefing/` (raiz do workspace) vão num commit próprio no `master` da raiz, no fim de cada subprojeto *(decisão do autor)*.

## 5. Abordagem escolhida

Três formas de levar o canvas ao código foram consideradas:

| Abordagem | Troca |
|---|---|
| **Por componente, depois por fluxo (escolhida)** | Primeiro fecha a atualização e troca os componentes partilhados em toda a app; depois cada fluxo do canvas é um subprojeto. Cada MR cabe numa revisão, e os fluxos começam sobre uma base já no DS. |
| Por fluxo, de ponta a ponta | Cada fluxo trocaria também os componentes partilhados que usa. Os mesmos componentes mudariam em vários MRs, com conflitos entre fluxos. |
| Ecrã a ecrã, reescrito do zero sobre os templates | Mais limpo no fim, mas perde a lógica e os testes que já funcionam, e um MR por ecrã não deixa ver o comportamento de um fluxo inteiro. |

## 6. Decisões

### 6.1 Já tomadas

- Sem wrappers locais do DS; contornos temporários levam `shortcut:` e um pedido ao DS ([plan.md](plan.md) §3).
- Confirmações: `IGRPAlertDialog`. Eliminar = `variant="destructive"` + `confirmText`; desativar/ativar = `variant="primary"` com ícone de cadeado (M12#1); a ação devolve uma Promise e, se falhar, lança um erro para o diálogo ficar aberto com a mensagem (R20).
- Pesquisa em listas: `IGRPListToolbarSearch`; filtros: `IGRPFacetFilter` (contagens por opção em `count`).
- O `app-center.css` guarda só a camada da app (tons suaves de estado, mosaicos, estrela, barra de scroll).
- **D7 · Ramos e MRs** (decidido pelo developer, 03/12/2026): cada subprojeto tem um ramo próprio cortado de `refactor/app-center-v3` e termina num MR para `refactor/app-center-v3`. Os subprojetos correm em série; cada um é revisto e revertido sozinho.
- Os testes seguem a costura que já existe: componente da feature com Testing Library em `src/__tests__/<domínio>/`.

### 6.2 Decisões do revisor

**Aprovadas a 03/12/2026: D1 (a), D2 (a), D3 (a), D4 (a), D5 (a).** As opções ficam abaixo como registo. D6 continua por confirmar.

**D1 · Validação dos formulários.** O canvas (M02, M21) valida só no envio e põe o foco no primeiro campo com erro. O `IGRPForm` v3 valida ao sair do campo e põe o foco num resumo de erros no topo.
- (a) **Seguir o DS v3 e atualizar os boards** (recomendado): um só comportamento em todas as apps; o foco no resumo não se pode desligar.
- (b) `validationMode="onSubmit"` em todos os formulários: fica mais perto do board, mas o foco continua no resumo.

**D2 · Marca (Brand) com o DS v3.** O DS v3 só emite `--primary` (e `--link` no escuro), e cada cor tem de passar `igrpCheckEntityAccent`. A Personalização (T19) edita hoje 73 tokens (50 do núcleo, 23 da app); 16 testes falham.
- (a) **Reduzir o editor ao que o DS aceita** (recomendado): a cor de destaque e os logótipos, mais os 23 tokens da camada da app. Marcas guardadas com outros tokens deixam de os aplicar.
- (b) A app continua a emitir os tokens do núcleo por conta própria: mantém o editor, mas contraria o DS e o contraste deixa de estar garantido.

**D3 · Campo do código no convite (T20).** O board desenha uma caixa por dígito (`InputOTP`); o DS v3 recomenda `IGRPOtpField`, um só campo numérico.
- (a) **`IGRPOtpField`** (recomendado): mais acessível, colar funciona sempre; muda o board.
- (b) `InputOTP` como no board.

**D4 · Pedidos ao DS em falta.** `IGRPListToolbarSearch` sem `disabled`/limpar/Escape e `IGRPCombobox` sem `disabledReason` ([plan.md](plan.md) §3).
- (a) **Pedir ao DS e seguir com o contorno `shortcut:`** (recomendado): não bloqueia os fluxos.
- (b) Esperar pela versão do DS antes do subprojeto que precisa.

**D5 · Instruções de agente da app.** `CLAUDE.md` e `AGENTS.md` são hoje os do template.
- (a) **Repor as regras da app e manter do template só o que se aplica** (recomendado), com `.agents/rules/ui.md` e `permissions.md` trazidos do template para a app.
- (b) Ficar com os do template e acrescentar uma secção da app.

**D6 · Dados que a API pode não dar** (não é escolha, é confirmação). Motivo de atribuição e de revogação na auditoria (M22, T09#6), «quem usa a conta» (M17), código da ação de auditoria (T18#1), data de expiração do convite (T08#2). O revisor confirma com a equipa da API quais existem; os que faltam ficam fora do ecrã e entram como pedido ([plan.md](plan.md) §4).

## 7. Subprojetos

Cada subprojeto é independente: tem a sua spec e o seu plano, é executado com `subagent-driven-development` e termina num MR revisível (D7). A ordem é obrigatória até SP1; depois SP2–SP6 podem correr em qualquer ordem, um de cada vez.

```
SP0 → SP-Marca → SP1 → (SP2 · SP3 · SP4 · SP5 · SP6) → SP7
```

SP-Marca vem logo a seguir a SP0 porque os 16 testes da marca só ficam verdes com D2. SP0 é a única exceção: fecha com esses 16 vermelhos, e nenhum subprojeto depois de SP-Marca fecha com testes vermelhos conhecidos *(decisão do autor)*.

**Quando uma decisão contraria o board** (D1, D3): manda o comportamento do DS. O subprojeto segue o DS e regista a diferença; atualizar o board é uma tarefa de design à parte e não bloqueia o código *(decisão do autor)*.

Para cada subprojeto: **Âmbito** (o que entra), **Boards** (a ler no canvas e na «Rastreabilidade»), **Foco de revisão** (o que o plano copia para «Review Focus»), **Feito quando** (em [validation.md](validation.md)).

### SP0 · Fechar a atualização

- **Âmbito**: repor `CLAUDE.md` e `AGENTS.md` da app (D5); reescrever os testes do `middleware` contra `proxy.ts` ou apagá-los se testam código que já não existe; corrigir os 22 testes que partiram com o `a1ed608` (login, logout, `auth-instance`, `i18n/actions`, «Proxy» no `pt.json`); apagar `vitest.config.mts`; aplicar D1 a todos os `IGRPForm`.
- **Boards**: nenhum.
- **Foco de revisão**: login e logout com pré-visualização ligada e desligada; chegada de outro site com sessão viva; `callbackUrl` sempre sanitizado.

### SP-Marca · Personalização no DS v3

- **Âmbito**: aplicar D2 ao editor de marca, ao catálogo de tokens (`token-defaults.ts`, `app-tokens.ts`) e aos 16 testes; trocar `ColorField`/`FileUploadField` por `IGRPInputColor`/`IGRPInputFile` (T19#3); contraste calculado ao editar (T19#1); barra fixa que não tapa o último campo (T19#2).
- **Boards**: T19.
- **Foco de revisão**: marca já guardada com tokens que deixam de existir; cor abaixo de 3:1 bloqueia «Guardar»; logótipo escuro em falta.

### SP1 · Componentes partilhados (restantes)

- **Âmbito**: trocar pelo DS os locais da lista em [plan.md](plan.md) §2 e as 13 pesquisas feitas à mão (S18); badges de estado → `IGRPStatusBadge`; estados vazios → `IGRPEmptyState`; menus ⋯ → `IGRPRowActions` com o nome da linha (R23); separadores entre rotas → `IGRPTabs as="nav"`; `sonner` direto → `useIGRPToast` com `id` fixo (TOASTS#1, TOASTS#3); apagar componentes e chaves mortas (TOASTS#7).
- **Boards**: M29 (filtros e seletores), Toasts, e o padrão «Padrões» de cada lista.
- **Foco de revisão**: dois erros seguidos dão um só toast; o toast de erro não fecha sozinho; pesquisa e filtro limpos voltam a mostrar tudo; menu ⋯ com teclado.

### SP2 · OAuth e contas de serviço

- **Âmbito**: T12–T17, M12–M17. Críticos: T13 (registo) e M15 (segredo mostrado uma vez).
- **Foco de revisão**: o segredo nunca entra na cache nem reaparece; rodar o segredo não fecha o fluxo antes de o mostrar; eliminar uma conta em uso; cliente ligado a conta de serviço.

### SP3 · Departamentos

- **Âmbito**: T10, O1, M02–M07. Uma só árvore (`IGRPTreeView` em `IGRPResponsivePanel`) para desktop e 375 px (O1#1).
- **Foco de revisão**: teclado na árvore (setas, `aria-selected`, `aria-expanded` só em nós com filhos); eliminar departamento com subdepartamentos; «Criar e adicionar outro».

### SP4 · Convites

- **Âmbito**: T20–T23, M21, M26. Aplica D3.
- **Foco de revisão**: convite inexistente ou já usado leva ao convite inválido (T20#1); toast «Convite aceite» depois de recarregar (T21#1); sessão na conta errada.

### SP5 · Utilizadores e perfis

- **Âmbito**: T08, T09, M08–M10, M18–M25. Atribuição de perfis em lote num só diálogo (M22).
- **Foco de revisão**: o único superadministrador não pode ser revogado (T09#6); perfis já atribuídos aparecem bloqueados; terminar sessão exige motivo.

### SP6 · Entrada e definições

- **Âmbito**: T01–T07, T18, M01, M11, M27, M28.
- **Foco de revisão**: atalho «/» no catálogo; erro do perfil com `error.tsx` próprio; reordenar aplicações sem arrastar (T07#9); ações de auditoria em PT e tipo desconhecido em mono.

### SP7 · Auditoria v3

- **Âmbito**: auditoria de todos os ecrãs e atualização de `design/briefing/matriz.md` e `cobertura.md`. Método *(decisão do autor)*: (1) `/impeccable audit` por fluxo, só relatório, como no fecho de cada fase do design; (2) medição do render da app a correr, em pré-visualização, a 1440 px e 375 px, em claro e escuro, com `design/tools/auditar.js` adaptado de boards para URLs; (3) gravidade na escala da matriz (Crítico, Alto, Média, Baixa). O estado «código» entra em `design/briefing/gerar-matriz.js` e `estado.json` como parte deste subprojeto.
- **Foco de revisão**: um achado só fecha se a auditoria o confirmar no código.

## 8. O que fica para quem constrói

- Os nomes de ficheiros, a divisão em tarefas e os testes exatos de cada subprojeto.
- Os textos que o board não mostra, desde que sigam R32 e o glossário de `CONTEXT.md`.
- Como compor um template de página quando o board e o componente do DS diferem em detalhe de espaçamento: vale o DS.
- Se um componente local tem uso único e o DS cobre o caso, apagá-lo sem perguntar.
