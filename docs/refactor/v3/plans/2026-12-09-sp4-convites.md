# SP4 · Convites — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o fluxo de aceitar um convite (T20, T21, M26), o convite por aceitar (T22), os erros do convite (T23) e o diálogo de convidar (M21) seguem os boards e os componentes do DS v3, com D3 aplicada (`IGRPOtpField`).

**Architecture:** primeiro a classificação dos erros da API (lógica pura, `invite-flow-state.ts`). Depois a casca: todos os ecrãs de convite passam a `IGRPAuthCardLayout`, que traz a marca, a barra de preferências, o `h1` e o progresso; saem `InviteCardShell` e `InviteStepHeader`. A seguir, um ecrã por tarefa: pendente e erros, passo do email e resposta, código (`IGRPOtpField`), aceitar e recusar. O diálogo de convidar fecha. As ações em `src/actions/user.ts` e os hooks em `use-users.ts` não mudam.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, react-hook-form + Zod v4, next-intl 4, TanStack Query 5, Vitest 5 + Testing Library, `@igrp/igrp-framework-react-design-system` `0.3.0-next.1`, `@igrp/framework-next-ui` `0.3.0-next.4`.

**Spec:** [requirements.md](../requirements.md) §7 «SP4» e D3; linhas T20–T23 e M21 em [plan.md](../plan.md) §1 (linhas 31–34) e §3 (linha 85); critérios em [validation.md](../validation.md) «SP2 a SP6»; achados T20#1–T23#4 e M21#1–M21#4 em `design/briefing/problemas.md` (raiz do workspace, linhas 1708–1771), e os sistémicos S6, S9, S10, S11, S14, S16, S17, S20, S22 e S24. Boards: canvas «Application Center v3», ficheiros `project/T20Convite.dc.html`, `T21Aceitar.dc.html` (T21 e M26), `T22Pendente.dc.html` (T22 e T23) e `M21Convidar.dc.html`.

**Ramo:** `refactor/app-center-v3-sp4-convites`, cortado de `refactor/app-center-v3` em 231bbc5 (D7). Já existe.

## Global Constraints

- Pacotes: `@igrp/*` em `0.3.0-next.*` (tag `next`); Next.js `16.4.6`; React `19.3.1`; Node `>=24.22.2`; `pnpm` `12.15.0`. O DS fica em `0.3.0-next.1` até ao fim do SP4.
- UI só de `@igrp/igrp-framework-react-design-system`: Horizon (`IGRP*`) primeiro, primitiva só se não houver Horizon. Tokens só de `/tokens`. Nunca `npx shadcn add`.
- Sem wrapper nem cópia local de um componente do DS (R29). Um contorno temporário leva `// shortcut: <limite>, <quando mudar>`.
- Regras de design: `.interface-design/system.md` R01–R48; voz PT-PT (R32): sentence case, «Guardar», nunca «Salvar», sem «Você», sem «tu», «ligação» e não «link», «Pesquisar» e não «Procurar».
- Texto do utilizador em `src/i18n/messages/pt.json`, no namespace `users.invite`. `en.json` e `fr.json` têm exatamente as mesmas chaves, com o mesmo sentido. As mensagens com plural incluem `=0`. Uma chave que fica sem leitor sai dos 3 catálogos na mesma tarefa.
- Foco: `focus-visible:focus-ring`; texto de ligação: `text-link`; o `check:ui` bloqueia `ring-ring`, `ring-primary/*`, `text-primary` em texto, `space-x/y-*`, `text-[10px]` e cores literais.
- Formatação: Biome. Não corras `pnpm lint` (altera `docs/`); usa `npx biome check --write <ficheiros>`. O CI corre `biome ci .`.
- O modo de pré-visualização (`IGRP_PREVIEW_MODE=true`, `AUTH_PROVIDER=none`) não deve partir mais do que já parte hoje. O `callbackUrl` continua sanitizado.
- Quando o board contraria o DS, manda o DS, e a diferença fica na mensagem do commit.
- `pnpm test` fica 100 % verde no fim de cada tarefa.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Comandos

- Um ficheiro de teste: `pnpm vitest run <caminho>`.
- Gates: `pnpm typecheck`, `pnpm check:ui`, `pnpm lint:i18n`, `pnpm exec biome ci .`, `pnpm test`. A suite completa demora entre 5 e 10 minutos: corre-a no fim de cada tarefa, não a cada passo.

## Decisões deste plano

- **Já feito, fora do SP4:** T20#2. `MISMATCH_PATTERNS` já tem `/ne correspond pas/i` e `/n['’]appartient pas/i`.
- **O email do convite está em `identifierValue`.** O `InvitationDTO` da API já não tem `email` (`identifierType` + `identifierValue`). Hoje `toInvitationLike` lê `record.email`, por isso o passo de resposta mostra o email vazio. A Task 4 corrige o mapeador.
- **Dados que a API não dá ficam fora do ecrã (D6).** O `InvitationDTO` não tem o nome da aplicação. Saem a linha «Aplicação» (T21), a aplicação na descrição do passo do email (T20) e o nome da aplicação no título do M26 e no toast (T21). O texto usa o departamento quando existe. `invitedBy` existe e aparece como «Convidado por».
- **Casca única: `IGRPAuthCardLayout`.** Cada ecrã passa `brand`, `controls`, `title` (o `h1`; o board desenha `h2`, manda o DS), `description`, `steps`/`current` e `footer`. `brand` e `controls` vêm de `useInviteChrome()`; o layout `(invite)` deixa de desenhar o logótipo e os seletores fixos. Saem `invite-card-shell.tsx`, `invite-step-header.tsx` e os ícones grandes por cima do título (o DS não tem esse espaço). Os passos são `email` «Email», `code` «Código» e `accept` «Aceitar». O DS mostra-os no seu formato compacto, «Etapa n de m», e não em lista como o board. O passo do código não mostra os passos, porque `IGRPOtpField` não aceita `steps`.
- **Marca por omissão (T23#1).** `brand.name` é sempre «Centro de Aplicações». `brand.logo` é o logótipo largo da organização quando existe. Quando não existe, é `<IGRPBrandLockup appName="Horizon" />`, o símbolo Horizon do DS. A marca nunca fica vazia.
- **Código com `IGRPOtpField` (D3).** O componente é um cartão inteiro: título «Código de verificação», «Verificar», «Enviar novo código» com contagem de 60 s e os estados inválido, expirado e reenviado. Os textos são do DS e não do board. `onSubmit` devolve `{ ok: true }` ou `{ error: "invalid" }`. Um erro da API classificado como `expired`, `mismatch` ou `invalid` muda o ecrã para o erro do convite e devolve `{ error: "invalid" }`. `onSwitchAccount` volta ao passo do email («Entrar com outra conta» é o texto do DS). Saem `invite-otp-step.tsx`, `lastSentAt`, `RESEND_COOLDOWN_MS` e a ação `resend-sent`.
- **Foco no título ao mudar de ecrã (T21#2, T23#3).** O `h1` do `IGRPAuthCardLayout` não recebe foco. A página de aceitar envolve a casca num `div` com `ref`. Um efeito sobre `step.kind` faz `h1.tabIndex = -1; h1.focus()`, exceto no primeiro render. Leva `// shortcut: o DS não foca o h1 ao mudar de passo, mudar quando IGRPAuthCardLayout tiver autoFocusTitle`.
- **Aceitar mostra o toast depois do recarregamento (T21#1).** `handleAccept` faz `window.location.assign("/?convite=aceite")`. `InviteAcceptedToast`, um componente cliente montado em `src/app/(igrp)/(home)/page.tsx`, lê `convite=aceite`. Mostra o toast `id: "invite.accepted"` e retira o parâmetro com `window.history.replaceState`, sem pedido ao servidor.
- **Recusar com `IGRPAlertDialog` (M26, S20).** É `variant="destructive"`, sem confirmação escrita: recusar não apaga dados, e a pessoa pode pedir outro convite.
- **Convite pendente com o email (T22#1).** `pending/page.tsx` passa a servidor assíncrono e lê `(await verifySession()).user?.email`. O email entra no texto «Entrou como …». Sem sessão real, em pré-visualização, a frase não aparece.
- **M21: departamento e perfis obrigatórios.** O board marca «Departamento *» e «Perfis *». Hoje são opcionais («opcional» no `assignRolesHint`). Passam a obrigatórios no schema (`departmentCode: z.string().min(1, …)`, `roleCodes: z.array(z.string()).min(1, …)`). «Idioma do email» continua opcional, com o idioma atual por omissão. Custo se estiver errado: voltar a pôr `.optional()`.
- **M21 com o DS.** `IGRPFormDialog size="md"` + `IGRPDialogFormFooter` envolvem o formulário react-hook-form que já existe (como no SP2 e no SP3). O departamento usa `IGRPCombobox name="departmentCode"`, e os perfis usam `IGRPMultiSelect name="roleCodes"`. Ambos ficam ligados pelo contexto do formulário; confirma em `combobox.js` e `multi-select.js` que leem `useFormContext`, e usa `value`/`onChange` se não lerem. O botão «Enviar convite» está sempre ativo (M21#1). `noValidate` no `<form>`. Sai `src/components/multi-select-field.tsx` com o seu teste: era o único uso.
- **`<title>` (S9).** `/invite/accept` → «Convite»; `/invite/pending` → «Convite por aceitar». O sufixo «· Centro de Aplicações» vem do template do layout raiz. `/invite` e `/invite/invite-error` só redirecionam e não têm título.
- **Fora do SP4:** a coluna de expiração do convite na lista de utilizadores (T08#2, SP5) e um código de erro estruturado na API (a classificação continua pelo texto, ver o `NOTE` em `invite-flow-state.ts`).

## Review Focus

1. Um convite inexistente ou já usado, detetado ao validar o email ou o código, mostra «Este convite não é válido» e não um erro no campo (T20#1). (Task 1, teste `classifies not-found and already-used as invalid`; Task 4, teste `shows the invalid invitation when the email check says not found`.)
2. Depois de aceitar, a página inicial mostra o toast «Convite aceite» e o URL fica sem `?convite=aceite` (T21#1). (Task 6, teste `shows the accepted toast once and clears the query`.)
3. Com sessão numa conta diferente da do convite, o ecrã diz «O convite é para outra conta» com o email da sessão, e «Usar outra conta» leva a `/logout`. (Task 3, teste `names the signed-in email on the other-account error`.)
4. Ao passar do email para o código e do código para aceitar, o foco fica no `h1` do novo ecrã (T21#2). (Task 4, teste `moves focus to the new title after each step`.)
5. Um código errado deixa a pessoa no passo do código com o erro do DS. Um convite expirado durante o código leva ao ecrã «O convite expirou». (Task 5, testes `keeps the code step on a wrong code` e `leaves the code step when the invitation expired`.)
6. No M21, submeter vazio mostra os erros de email e de departamento e foca o email. Os perfis ficam desativados até haver departamento. (Task 7, teste `shows field errors on an empty submit`.)
7. Sem logótipo largo, a marca mostra o símbolo Horizon e «Centro de Aplicações» (T23#1). (Task 2, teste `falls back to the platform mark without a wide logo`.)

---

### Task 1: Classificar «não encontrado» e «já utilizado» como convite inválido (T20#1)

**Files:**
- Modify: `src/features/users/components/invite/invite-flow-state.ts`
- Test: `src/__tests__/users/lib/invite-flow-state.test.ts`

**Interfaces:**
- Produces: `InviteErrorClass = "expired" | "mismatch" | "invalid" | "other"`; a ação `{ type: "invitation-invalid"; message?: string }`, aceite em `email-entry`, `email-auto-submit` e `otp-entry`, que leva a `{ kind: "invalid-invitation", message }`.

- [ ] **Step 1: Write the failing tests**

```ts
it("classifies not-found and already-used as invalid", () => {
  for (const msg of ["Convite não encontrado", "Convite já utilizado", "Invitation not found",
    "Invitation already used", "Invitation introuvable", "Invitation déjà utilisée"])
    expect(classifyInviteError(msg)).toBe("invalid");
});
it("still classifies expiry before invalid", () => {
  expect(classifyInviteError("Convite expirado")).toBe("expired");
});
it("moves an in-flight step to invalid-invitation", () => {
  for (const state of [{ kind: "email-entry" }, { kind: "otp-entry", email: "a@b.cv" }] as const)
    expect(inviteFlowReducer(state as Step, { type: "invitation-invalid", message: "x" }))
      .toEqual({ kind: "invalid-invitation", message: "x" });
  expect(inviteFlowReducer({ kind: "response" }, { type: "invitation-invalid" })).toEqual({ kind: "response" });
});
```

- [ ] **Step 2: Run** `pnpm vitest run src/__tests__/users/lib/invite-flow-state.test.ts`. Expected: FAIL (3 tests).
- [ ] **Step 3: Implement.** `INVALID_PATTERNS`: `/não encontrad/i`, `/nao encontrad/i`, `/not found/i`, `/já (foi )?utilizad/i`, `/ja (foi )?utilizad/i`, `/already used/i`, `/introuvable/i`, `/déjà utilisé/i`. Order in `classifyInviteError`: expired, mismatch, invalid, other. Add the reducer case with the same guard as `token-expired`.
- [ ] **Step 4: Run** the file again. Expected: PASS.
- [ ] **Step 5: Commit** `feat(invite): classify not-found and already-used invitations (T20#1)`.

### Task 2: Casca `IGRPAuthCardLayout` e marca (T23#1, S6, S16)

**Files:**
- Create: `src/features/users/components/invite/use-invite-chrome.tsx`
- Modify: `src/features/branding/components/invite-brand-logo.tsx`, `src/app/(invite)/layout.tsx`
- Test: `src/__tests__/users/components/invite/use-invite-chrome.test.tsx`, `src/__tests__/app/invite-layout.test.tsx`

**Interfaces:**
- Produces: `useInviteChrome(): Pick<IGRPAuthCardLayoutProps, "brand" | "controls">`. `brand = { name: t("chrome.appName"), logo: <InviteBrandLogo /> }`, e `controls = <><SessionLocaleSwitcher /><IGRPTemplateModeSwitcher /></>`. `InviteBrandLogo` devolve o logótipo largo em linha, sem `fixed`, ou `<IGRPBrandLockup appName="Horizon" />` quando não há logótipo largo.

- [ ] **Step 1: Write the failing tests.** `falls back to the platform mark without a wide logo`: com `useIGRPBranding` a devolver `logos.wide` indefinido, renderiza `<IGRPAuthCardLayout {...chrome} title="x">` e verifica o texto «Centro de Aplicações» e o lockup «Horizon». `shows the wide logo when set`: com `wide.light`, há uma `img` com o `alt` `branding.logoAlt`. O teste do layout passa a verificar que o layout não desenha logótipo nem seletores.
- [ ] **Step 2: Run** both files. Expected: FAIL.
- [ ] **Step 3: Implement.** Chave nova `users.invite.chrome.appName` «Centro de Aplicações» (en «Application Center», fr «Centre d'applications»). O layout fica só com `IGRPQueryProvider`, `children` e `IGRPToaster`.
- [ ] **Step 4: Run** both files. Expected: PASS. Os ecrãs ainda usam `InviteCardShell` até à Task 3.
- [ ] **Step 5: Commit** `feat(invite): auth card chrome with platform mark fallback (T23#1)`.

### Task 3: Convite por aceitar e erros do convite (T22, T23)

**Files:**
- Modify: `src/features/users/components/invite/invite-pending-state.tsx`, `invite-error-state.tsx`, `src/app/(invite)/invite/pending/page.tsx`
- Test: `src/__tests__/users/components/invite/invite-pending-state.test.tsx`, `invite-error-state.test.tsx`

**Interfaces:**
- Consumes: `useInviteChrome()` (Task 2).
- Produces: `InvitePendingState({ email }: { email?: string })`, que renderiza o seu próprio `IGRPAuthCardLayout`. `InviteErrorState({ kind, signedInEmail, onBackHome, onSignOut })`, com `kind` em `"invalid" | "mismatch" | "expired"`, também com o seu próprio `IGRPAuthCardLayout`. A prop `description` sai; o texto vem sempre do catálogo, e a mensagem da API já não substitui o texto do board.

Copy (pt), exata:
- Pendente: título «Tem um convite por aceitar»; descrição «Abra a ligação que recebeu por email para continuar.»; «Entrou como {email}.» (email em `<strong>`); «Se o email não chegou, confirme a pasta de spam ou peça um novo convite ao administrador da sua organização.»; botão `variant="ghost"` «Terminar sessão» → `/logout`.
- `invalid`: «Este convite não é válido» · «Pode já ter sido usado ou a ligação estar incompleta. Abra novamente a ligação do email ou peça um novo convite ao administrador.» · botão «Voltar ao início».
- `mismatch`: «O convite é para outra conta» · «Entrou como {email}, mas o convite foi enviado para outro email. Entre com a conta certa para o aceitar.» (sem email: «O convite foi enviado para outro email. Entre com a conta certa para o aceitar.») · «Voltar ao início» (`variant="ghost"`) e «Usar outra conta» (primário) → `onSignOut`.
- `expired`: «O convite expirou» · «O prazo deste convite terminou. Peça um novo convite ao administrador.» · «Voltar ao início».
- Sem eyebrows (T22#2, T23#4). «Usar outra conta» deixa de ser `destructive` (T23#2).

- [ ] **Step 1: Write the failing tests:** `shows the signed-in email on the pending page`; `hides the email sentence without a session email`; `names the signed-in email on the other-account error` (verifica também que «Usar outra conta» chama `onSignOut` e não tem a classe `destructive`); `uses the board copy for invalid and expired`.
- [ ] **Step 2: Run** both files. Expected: FAIL.
- [ ] **Step 3: Implement.** `pending/page.tsx` é `async`: `const session = await verifySession();` → `<InvitePendingState email={session.user?.email ?? undefined} />`, com `generateMetadata` → `users.invite.pendingState.pageTitle` «Convite por aceitar». Remove as chaves `eyebrow` e `errorStates.*.eyebrow` dos 3 catálogos.
- [ ] **Step 4: Run** both files. Expected: PASS.
- [ ] **Step 5: Commit** `feat(invite): pending and error screens on the auth card (T22, T23)`.

### Task 4: Página de aceitar, passo do email e resposta (T20#3, T20#4, T21#2, T21#4)

**Files:**
- Modify: `src/features/users/components/invite/accept-invite-page.tsx`, `invite-email-step.tsx`, `invite-response-step.tsx`, `invite-rejected-step.tsx`, `src/app/(invite)/invite/accept/page.tsx`
- Delete: `invite-card-shell.tsx`, `invite-step-header.tsx`
- Test: `src/__tests__/users/components/invite/accept-invite-page.test.tsx` (novo; usa mocks de `@/features/users/use-users`, `next-auth/react` e `next/navigation`)

**Interfaces:**
- Consumes: Tasks 1–3. A página trata `classifyInviteError(...) === "invalid"` em `dispatchEmailFailure`, `dispatchOtpFailure` e na validação automática, com `dispatch({ type: "invitation-invalid", message })`. Passa `signedInEmail = currentUser?.email ?? session?.user?.email` ao `InviteErrorState`.
- Produces: `toInvitationLike(dto)` lê o email de `identifierValue` (com `email` como alternativa) e `invitedBy`. `InvitationLike` ganha `invitedBy?: string`. Cada passo é um `IGRPAuthCardLayout` com `steps` (`email` «Email», `code` «Código», `accept` «Aceitar») e `current`.

Copy (pt), exata:
- Email: título «Confirme o seu email»; descrição «Recebeu um convite para o departamento {department}. Indique o email onde o recebeu.» (sem departamento: «Indique o email onde recebeu o convite.»); rótulo visível «Email»; placeholder «nome@organizacao.cv»; botão «Continuar», sempre ativo; erro de formato «Indique um email válido, p. ex. nome@dominio.cv.»; `errors.emailValidation` «Não foi possível validar o email. Confirme o endereço e tente novamente.»
- Resposta: título «Aceitar o convite»; «Reveja os detalhes antes de confirmar.»; linhas «Departamento», «Perfis» e «Convidado por»; botões «Aceitar convite» (primário) e «Recusar» (outline). A 375 px, «Aceitar convite» fica em cima.
- Recusado: «Convite recusado» · «Recusou o acesso a esta aplicação. Se mudar de ideias, peça um novo convite ao administrador.» · «Voltar ao início». O ecrã leva `role="status"`.
- O carregamento («A validar convite…», «A validar email…») usa `IGRPLoadingState` dentro da casca; sai o `LoadingState` local.

- [ ] **Step 1: Write the failing tests:** `shows the invalid invitation when the email check says not found`; `moves focus to the new title after each step` (email válido → o `h1` é `document.activeElement`); `reads the invited email from identifierValue`; `keeps the submit enabled and shows the format error on submit`.
- [ ] **Step 2: Run** the file. Expected: FAIL.
- [ ] **Step 3: Implement.** O foco no `h1` segue a Decisão. `accept/page.tsx` exporta `generateMetadata` → `users.invite.accept.pageTitle` «Convite». A resposta continua a usar o `AlertDialog` local até à Task 6.
- [ ] **Step 4: Run** the file and `src/__tests__/users`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(invite): accept flow on the auth card, visible email label, focus on step change (T20, T21)`.

### Task 5: Código com `IGRPOtpField` (D3, T21#3)

**Files:**
- Modify: `accept-invite-page.tsx`, `invite-flow-state.ts`
- Delete: `invite-otp-step.tsx`
- Test: `accept-invite-page.test.tsx`, `invite-flow-state.test.ts`

**Interfaces:**
- Consumes: `IGRPOtpField` com `destination={step.email}`, `onSubmit`, `onResend`, `onSwitchAccount`, `brand` e `controls` de `useInviteChrome()`.
- Produces: `Step` `otp-entry` fica `{ kind: "otp-entry"; email: string }`; saem `otpError`, `lastSentAt`, `RESEND_COOLDOWN_MS`, `otp-error` e `resend-sent`.

- [ ] **Step 1: Write the failing tests:** `keeps the code step on a wrong code` (a API devolve «Código inválido»; o DS mostra «O código não está correto…» e o campo continua); `leaves the code step when the invitation expired` (a API devolve «Convite expirado» → «O convite expirou»); `goes back to the email step on switch account`.
- [ ] **Step 2: Run** both files. Expected: FAIL.
- [ ] **Step 3: Implement** `onSubmit` com `validateOtp.mutateAsync`, segundo a Decisão. `onResend` reutiliza `validateEmail.mutateAsync` e mantém o toast de erro `id: "invite.resend"`, mas sem o toast de sucesso, porque o DS já mostra «Enviámos um novo código…». Remove as chaves `otpStep.*`, `steps.*.sub` e `toasts.resendSuccess` dos 3 catálogos.
- [ ] **Step 4: Run** both files. Expected: PASS.
- [ ] **Step 5: Commit** `feat(invite): verification code with IGRPOtpField (D3)`.

### Task 6: Recusar com `IGRPAlertDialog` e toast depois de aceitar (M26, T21#1)

**Files:**
- Create: `src/features/users/components/invite/invite-accepted-toast.tsx`
- Modify: `invite-response-step.tsx`, `accept-invite-page.tsx`, `src/app/(igrp)/(home)/page.tsx`
- Test: `src/__tests__/users/components/invite/invite-accepted-toast.test.tsx`, `invite-response-step.test.tsx`

**Interfaces:**
- Produces: `InviteAcceptedToast(): null`. Componente cliente; corre uma vez quando `useSearchParams().get("convite") === "aceite"`.

Copy (pt), exata: M26 título «Recusar o convite?»; descrição «Não fica com acesso a esta aplicação. Para entrar mais tarde, terá de pedir um novo convite ao administrador.»; botões «Cancelar» e «Recusar convite». Toast: «Convite aceite» · «Já pode usar as aplicações a que o convite lhe dá acesso.»

- [ ] **Step 1: Write the failing tests:** `shows the accepted toast once and clears the query` (com `?convite=aceite`: `igrpToast` uma vez com `id: "invite.accepted"`, e `history.replaceState` chamado com `/`); `does nothing without the query`; `asks before rejecting` (clicar em «Recusar» abre um `alertdialog` com o título do M26; «Recusar convite» chama `onReject`).
- [ ] **Step 2: Run** both files. Expected: FAIL.
- [ ] **Step 3: Implement.** `handleAccept` deixa de chamar `igrpToast` no sucesso e faz `window.location.assign("/?convite=aceite")`. A confirmação usa `IGRPAlertDialog variant="destructive"`; a descrição é texto simples, sem `<p>` dentro. Remove as chaves que ficam sem leitor.
- [ ] **Step 4: Run** both files and `src/__tests__/users`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(invite): reject with IGRPAlertDialog, accepted toast after reload (M26, T21#1)`.

### Task 7: Diálogo de convidar (M21, S10, S14, S17, S22, S24)

**Files:**
- Modify: `src/features/users/components/user-invite-dialog.tsx`
- Delete: `src/components/multi-select-field.tsx`, `src/__tests__/components/multi-select-field.test.tsx`
- Test: `src/__tests__/users/components/user-invite-dialog.test.tsx`

**Interfaces:**
- Consumes: `IGRPFormDialog`, `IGRPDialogFormFooter`, `IGRPInputText`, `IGRPCombobox`, `IGRPMultiSelect` (ver Decisões). As props públicas `UserInviteDialog({ open, onOpenChange })` não mudam.

Copy (pt), exata: título «Convidar utilizador»; descrição «Enviamos um convite por email. A pessoa escolhe a conta com que entra.»; «Email» (placeholder «Ex.: nome@organizacao.cv», erro «Indique um email válido, p. ex. nome@dominio.cv.»); «Departamento» (placeholder «Escolha o departamento», pesquisa «Pesquisar departamento…», erro «Escolha o departamento.»); «Perfis» (placeholder «Escolha pelo menos um perfil», ajuda sem departamento «Escolha primeiro o departamento.», erro «Escolha pelo menos um perfil.»); «Idioma do email»; botões «Cancelar» e «Enviar convite». Os toasts ficam como estão.

- [ ] **Step 1: Write the failing tests:** `shows field errors on an empty submit` (o botão está ativo; submeter vazio mostra os erros de email e de departamento, e o email recebe o foco); `disables roles until a department is picked`; `sends department, roles and locale`; `uses PT-PT sentence case` (título e botão).
- [ ] **Step 2: Run** the file. Expected: FAIL.
- [ ] **Step 3: Implement.** Sem `Popover`, `Command` nem `max-h-[95vh]`. Remove as chaves sem leitor (`userInfo`, `assignRoles`, `assignRolesHint`, `none`, `departmentEmpty`, `search`, `rolesNoneInDepartment` se não for usada) dos 3 catálogos.
- [ ] **Step 4: Run** the file and the full `pnpm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(users): invite dialog from the design system (M21)`.
