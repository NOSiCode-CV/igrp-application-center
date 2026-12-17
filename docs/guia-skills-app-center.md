# Guia: usar as skills de design no Application Center

Este guia diz que skill usar no Application Center e por que ordem.

Pasta: `access-management/frontend/application-center`.
Leia antes o `AGENTS.md` da app. Ele diz onde fica cada ficheiro e que skills usar.

Outros guias:
- [guia-skills-ds.md](guia-skills-ds.md): design system.
- [guia-skills-template.md](guia-skills-template.md): template demo-v1.
- [guia-skills-portal.md](guia-skills-portal.md): portal igrp.cv.

## Skills

| Skill | Faz | Altera código? |
|---|---|---|
| `impeccable` | Principal. Planeia, audita e pole os ecrãs. Lê o `PRODUCT.md` e o `DESIGN.md`. | Sim |
| `shadcn` | Dá as regras de UI desta app. | Sim |
| `web-design-guidelines` | Verifica a acessibilidade, a adaptação ao ecrã e as interações. | Não |
| `tanstack-query` | Ajuda a escrever os hooks `use-<domínio>.ts`. | Sim |
| `tanstack-table` | Ajuda a escrever as colunas de `IGRPDataTable`. | Sim |
| `improve-ui` | Compara os ecrãs com o design system e escreve planos em `design-plans/`. | Não |

## Regras

1. Abra o Claude Code na pasta da app, não na raiz do workspace.
2. Corrija um defeito de componente no DS, não na app. É o princípio 1 do `PRODUCT.md` da raiz.
3. Use as cópias das skills da app (`.claude/skills/`), que estão fixadas no `skills-lock.json`.
4. Peça sempre **refinamento**, nunca **redesenho**. O redesenho substitui a identidade «Atlântico».
5. Não use `/impeccable bolder` nem `/impeccable overdrive`. A app tem ecrãs de trabalho (modo Operate).
6. Não use a skill `igrp-module-architecture`. A app tem outra estrutura de pastas (secção 2).
7. Não use a skill `design-taste-frontend`. Ela serve sites públicos, não aplicações.
8. Não execute `npx shadcn add`. Os componentes vêm do DS.

## Fontes de verdade

| Ficheiro | Contém |
|---|---|
| `application-center/PRODUCT.md` | Utilizadores e objetivo da app. |
| `application-center/AGENTS.md` | Estrutura, autenticação, i18n e verificações. |
| `application-center/.agents/rules/ui.md` | Regras de UI. |
| `application-center/.agents/rules/permissions.md` | Regras de permissões. |
| `DESIGN.md` (raiz) | Tokens, tipografia e componentes da identidade «Atlântico». |

## 1. Antes de começar

1. Confirme que o `PRODUCT.md` da app está atual. Ele define os utilizadores: funcionários que abrem aplicações e poucos administradores.
2. A app não tem `DESIGN.md`. No pedido ao `impeccable`, indique o `DESIGN.md` da raiz:

   ```text
   /impeccable audit src/features/users. Usa ../../../DESIGN.md como DESIGN.md.
   ```

## 2. Onde fica o código

| Tipo de código | Pasta |
|---|---|
| Rotas | `src/app/` (`(generated)` é do iGRP Studio, não edite) |
| Funcionalidade | `src/features/<domínio>/` com `components/`, `*-schemas.ts` e `use-<domínio>.ts` |
| Ações do servidor | `src/actions/<recurso>.ts` |
| UI partilhada | `src/components/` |
| Textos | `src/i18n/messages/pt.json`, sob o nome da funcionalidade |

## 3. Criar ou alterar um ecrã

1. Execute `/impeccable shape <ecrã>` para planear o ecrã.
2. Siga as regras da skill `shadcn`.
3. Use um componente Horizon primeiro (`IGRPButton`, `IGRPForm`, `IGRPDataTable`, …), depois um primitivo.
4. Use `tanstack-query` para os hooks e `tanstack-table` para as colunas das tabelas.
5. Coloque os textos em `src/i18n/messages/pt.json`.
6. Execute `/impeccable audit <ecrã>` e corrija os erros de acessibilidade.
7. Execute `/impeccable harden <ecrã>` para os erros, o estado vazio e o carregamento.
8. Execute `/impeccable polish <ecrã>`.
9. Execute as verificações da secção 6.

## 4. Se o defeito vem do DS

1. Pare a correção na app.
2. Registe o defeito.
3. Corrija o defeito no design system. Siga o [guia do DS](guia-skills-ds.md).
4. Atualize a versão do DS na app depois da publicação.

## 5. Rever a app antes de uma versão

1. Execute o `improve-ui` sobre um fluxo principal: o lançador de aplicações ou `/settings/users`.
2. Escolha os planos a aplicar. Os planos ficam em `design-plans/`.
3. Aplique cada plano numa sessão nova, com os passos da secção 3.

## 6. Verificações

Execute estes comandos antes de dar uma alteração como feita. O `check:ui` bloqueia o merge.

```powershell
pnpm check:ui
```

```powershell
pnpm typecheck
```

```powershell
pnpm test
```

```powershell
pnpm lint
```

O `pnpm lint` altera ficheiros: reveja o diff depois.
