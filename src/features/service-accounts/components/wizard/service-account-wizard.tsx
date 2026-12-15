"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  AlertDescription,
  cn,
  IGRPIcon,
  IGRPLink,
  IGRPPageHeader,
  IGRPWizard,
  useIGRPLeaveGuard,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";
import { type Path, type Resolver, useForm } from "react-hook-form";

import { useApplications } from "@/features/applications/use-applications";
import {
  CLIENT_FIELD_RENAME,
  makeOAuthClientSchemas,
  type OAuthClientFormValues,
  toCreateRequest,
} from "@/features/oauth-clients/oauth-client-schemas";
import { useOAuthClients } from "@/features/oauth-clients/use-oauth-clients";
import { useServerErrorMessage } from "@/i18n/server-error";
import { ROUTES } from "@/lib/constants";
import { applyFieldErrors } from "@/lib/form-errors";

import {
  initialWizardState,
  stepSummary,
  toAccountInput,
  type WizardStep,
  wizardReducer,
} from "../../lib/wizard-state";
import { machineClientFormValues } from "../../service-account-schemas";
import {
  useAvailableOAuthClients,
  useCreateServiceAccount,
  useCreateServiceAccountWithNewClient,
} from "../../use-service-accounts";
import { WizardAccessStep } from "./wizard-access-step";
import { WizardClientStep } from "./wizard-client-step";
import { WizardIdentityStep } from "./wizard-identity-step";
import { WizardNewClientForm } from "./wizard-new-client-form";
import { type WizardOutcome, WizardResult } from "./wizard-result";

function isNextSignal(error: unknown) {
  const digest = (error as { digest?: unknown } | null)?.digest;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

const STEPS: readonly WizardStep[] = [1, 2, 3];

export function ServiceAccountWizard({
  initialOAuthClientId,
}: {
  initialOAuthClientId?: string;
}) {
  const t = useTranslations("serviceAccounts");
  const serverError = useServerErrorMessage();
  const tClient = useTranslations("oauthClients");
  const router = useRouter();
  const { igrpToast } = useIGRPToast();
  const stepTitles: Record<WizardStep, string> = {
    1: t("wizard.stepIdentity"),
    2: t("shared.oauthClient"),
    3: t("wizard.stepAccess"),
  };
  const [state, dispatch] = useReducer(
    wizardReducer,
    initialOAuthClientId,
    initialWizardState,
  );
  // Until the admin picks a mode, start on a new client when none can be reused.
  const [pickedMode, setClientMode] = useState<"existing" | "new" | null>(null);
  const [outcome, setOutcome] = useState<WizardOutcome | null>(null);
  const available = useAvailableOAuthClients();
  const clientMode =
    pickedMode ??
    (!available.isLoading && !available.isError && available.data.length === 0
      ? "new"
      : "existing");
  // Continuar on steps 1 and 2 runs what the step registers here.
  const nextRef = useRef<(() => void | Promise<void>) | null>(null);
  const { data: allClients = [] } = useOAuthClients();
  const { data: applications = [] } = useApplications();
  const create = useCreateServiceAccount();
  const tClientValidation = useTranslations("oauthClients.validation");
  const { oauthClientFormSchema } = useMemo(
    () => makeOAuthClientSchemas(tClientValidation),
    [tClientValidation],
  );
  const clientForm = useForm<OAuthClientFormValues>({
    resolver: zodResolver(
      oauthClientFormSchema,
    ) as Resolver<OAuthClientFormValues>,
    defaultValues: machineClientFormValues(),
    mode: "onTouched",
  });
  const createWithClient = useCreateServiceAccountWithNewClient();
  // A client error sends the wizard back to step 2, which is not mounted yet
  // when setError runs, so its shouldFocus misses: focus once step 2 renders.
  const focusClientError = useRef(false);
  useEffect(() => {
    if (state.step !== 2 || !focusClientError.current) return;
    focusClientError.current = false;
    // getFieldState reads live errors; formState.errors is a render snapshot.
    const first = (
      Object.keys(clientForm.getValues()) as Path<OAuthClientFormValues>[]
    ).find((name) => clientForm.getFieldState(name).invalid);
    if (first) clientForm.setFocus(first);
  }, [state.step, clientForm]);

  // Anything the admin entered beyond the defaults (a preselected client from
  // ?oauthClientId counts as a default) makes Cancelar ask first. The steps
  // report input they hold locally until Continuar.
  const [stepDirty, setStepDirty] = useState(false);
  const newClientDirty = clientForm.formState.isDirty;
  const hasInput =
    stepDirty ||
    newClientDirty ||
    !!state.identity ||
    !!state.identityDraft ||
    state.roles.length > 0 ||
    state.permissions.length > 0 ||
    state.client?.kind === "new" ||
    (state.client?.kind === "existing" &&
      state.client.oauthClientId !== initialOAuthClientId);
  const { dialog, confirmLeave } = useIGRPLeaveGuard(hasInput && !outcome, {
    description: t("wizard.leaveDescription"),
  });

  const existingId =
    state.client?.kind === "existing" ? state.client.oauthClientId : undefined;
  const existing = allClients.find((c) => c.id === existingId);
  const existingActive =
    typeof existing?.active === "boolean" ? existing.active : undefined;
  const unavailable =
    !!existingId &&
    !available.isLoading &&
    !available.data.some((c) => c.id === existingId);

  const applicationCode =
    state.client?.kind === "new"
      ? state.client.values.applicationCode
      : existing?.applicationCode;
  const appName = applications.find((a) => a.code === applicationCode)?.name;
  const applicationLabel = applicationCode
    ? (appName ?? applicationCode)
    : t("shared.noApplication");

  const clientLabel = (id: string) => {
    const c = allClients.find((x) => x.id === id);
    return c
      ? c.clientName
        ? `${c.clientName} · ${c.clientId}`
        : c.clientId
      : id;
  };

  function failed(error: unknown) {
    if (isNextSignal(error)) throw error;
    igrpToast({
      id: "service-accounts.create",
      type: "error",
      title: t("wizard.failedTitle"),
      description:
        error instanceof Error ? serverError(error.message) : String(error),
    });
  }

  async function submitExisting() {
    try {
      await createOnExisting();
    } catch (error) {
      failed(error);
    }
  }

  async function createOnExisting() {
    if (!existingId) return;
    const input = toAccountInput(state);
    const result = await create.mutateAsync({
      oauthClientId: existingId,
      ...input,
      active: existingActive ?? input.active,
    });
    if (!result.success) {
      igrpToast({
        id: "service-accounts.create",
        type: "error",
        title: t("wizard.failedTitle"),
        // 409: the backend enforces one service account per client.
        description:
          result.status === 409
            ? t("wizard.alreadyHasAccount")
            : serverError(result.error),
      });
      return;
    }
    const client = existing ?? available.data.find((c) => c.id === existingId);
    if (!client) {
      router.push(`${ROUTES.SERVICE_ACCOUNTS}/${result.data.id}`);
      return;
    }
    // Board T17 «Fim do assistente»: say what the account can do now.
    setOutcome({
      kind: "created",
      client,
      accountId: result.data.id,
      accountName: result.data.name || input.name,
      roleCount: state.roles.length,
      newClient: false,
    });
  }

  async function submitNew() {
    try {
      await createWithNewClient();
    } catch (error) {
      failed(error);
    }
  }

  async function createWithNewClient() {
    if (state.client?.kind !== "new") return;
    const account = toAccountInput(state);
    const result = await createWithClient.mutateAsync({
      // "Ativa na criação" drives both the client and the account (spec §6.1).
      client: {
        ...toCreateRequest(state.client.values),
        active: account.active,
      },
      account,
    });
    if (result.success) {
      setOutcome({
        kind: "created",
        client: result.data.client,
        accountId: result.data.account.id,
        accountName: result.data.account.name || account.name,
        roleCount: state.roles.length,
        newClient: true,
      });
      // The secret now lives only in `outcome`; drop it from the MutationCache.
      createWithClient.reset();
      return;
    }
    if (result.failedStep === "serviceAccount") {
      setOutcome({
        kind: "accountFailed",
        client: result.client,
        error: result.error,
      });
      createWithClient.reset();
      return;
    }
    if (result.status === 409) {
      setClientMode("new");
      focusClientError.current = true;
      dispatch({ type: "goTo", step: 2 });
      clientForm.setError("clientId", { message: tClient("create.conflict") });
      return;
    }
    const marked = applyFieldErrors(
      clientForm,
      result.fieldErrors,
      CLIENT_FIELD_RENAME,
    );
    if (marked) {
      setClientMode("new");
      focusClientError.current = true;
      dispatch({ type: "goTo", step: 2 });
    }
    igrpToast({
      id: "service-accounts.create",
      type: "error",
      title: tClient("create.errorTitle"),
      description: serverError(
        marked ? (result.fieldSummary ?? result.error) : result.error,
      ),
    });
  }

  async function retryAccount() {
    try {
      await retryOnCreatedClient();
    } catch (error) {
      failed(error);
    }
  }

  async function retryOnCreatedClient() {
    if (outcome?.kind !== "accountFailed") return;
    const input = toAccountInput(state);
    const result = await create.mutateAsync({
      oauthClientId: outcome.client.id,
      ...input,
      // Match the client that was actually created.
      active:
        typeof outcome.client.active === "boolean"
          ? outcome.client.active
          : input.active,
    });
    if (!result.success) {
      setOutcome({ ...outcome, error: result.error });
      return;
    }
    setOutcome({
      kind: "created",
      client: outcome.client,
      accountId: result.data.id,
      accountName: result.data.name || input.name,
      roleCount: state.roles.length,
      newClient: true,
    });
  }

  const submitting = create.isPending || createWithClient.isPending;
  const intro: Record<WizardStep, string> = {
    1: t("identityStep.description"),
    2: t("clientStep.description"),
    3: t("accessStep.description"),
  };
  // The current step shows its intro; finished steps show what was chosen.
  const steps = STEPS.map((step) => ({
    id: String(step),
    title: stepTitles[step],
    description:
      step === state.step
        ? intro[step]
        : step < state.step
          ? stepSummary(state, step, t, clientLabel)
          : undefined,
  }));

  const continueNew = clientForm.handleSubmit((values) =>
    dispatch({ type: "chooseClient", client: { kind: "new", values } }),
  );

  function next() {
    if (state.step === 3)
      return state.client?.kind === "new" ? submitNew() : submitExisting();
    if (state.step === 2 && clientMode === "new") return continueNew();
    return nextRef.current?.();
  }

  // The page's one h1 and way back; the leave guards catch the link click.
  const header = (
    <>
      <IGRPLink
        href={ROUTES.SERVICE_ACCOUNTS}
        iconName="ArrowLeft"
        size="sm"
        underline="none"
        className="self-start text-muted-foreground"
      >
        {t("detail.back")}
      </IGRPLink>
      <IGRPPageHeader title={t("meta.newTitle")} />
    </>
  );

  if (outcome) {
    return (
      <div className="flex flex-col gap-4">
        {header}
        <div className="rounded-xl border border-border bg-card p-6">
          <WizardResult
            outcome={outcome}
            onRetry={retryAccount}
            isRetrying={create.isPending}
            onDone={(id) => router.push(`${ROUTES.SERVICE_ACCOUNTS}/${id}`)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {header}
      <p
        role="note"
        className={cn(
          "flex items-center gap-2 self-start rounded-lg px-3 py-2 text-sm font-medium",
          "bg-info-subtle text-info-subtle-foreground",
        )}
      >
        <IGRPIcon
          iconName="Info"
          className="size-4 shrink-0"
          aria-hidden="true"
        />
        {t("wizard.noteInfo")}
      </p>

      <IGRPWizard
        steps={steps}
        current={String(state.step)}
        onStepChange={(id) =>
          dispatch({ type: "goTo", step: Number(id) as WizardStep })
        }
        footer={{
          // Not offered mid-submit: leaving then would lose the new secret.
          back:
            state.step === 1 || submitting
              ? undefined
              : {
                  label: t("wizard.previous"),
                  onClick: () =>
                    dispatch({
                      type: "goTo",
                      step: (state.step - 1) as WizardStep,
                    }),
                },
          cancel: submitting
            ? undefined
            : {
                label: t("shared.cancel"),
                onClick: async () => {
                  if (await confirmLeave())
                    router.push(ROUTES.SERVICE_ACCOUNTS);
                },
              },
          next:
            state.step === 3
              ? {
                  label: t("accessStep.submit"),
                  pendingLabel: t("shared.creating"),
                  pending: submitting,
                  onClick: next,
                }
              : { label: t("shared.continue"), onClick: next },
        }}
      >
        {unavailable && state.step !== 2 ? (
          <Alert variant="destructive">
            <AlertDescription>{t("wizard.unavailable")}</AlertDescription>
          </Alert>
        ) : null}
        {state.step === 1 ? (
          <WizardIdentityStep
            state={state}
            dispatch={dispatch}
            applicationLabel={state.client ? applicationLabel : undefined}
            onDirtyChange={setStepDirty}
            nextRef={nextRef}
            clientActive={
              state.client?.kind === "existing" ? existingActive : undefined
            }
          />
        ) : state.step === 2 ? (
          <WizardClientStep
            state={state}
            dispatch={dispatch}
            available={available.data}
            loadFailed={available.isError}
            onRetry={available.refetch}
            mode={clientMode}
            onModeChange={setClientMode}
            onDirtyChange={setStepDirty}
            nextRef={nextRef}
            newClientForm={
              <WizardNewClientForm form={clientForm} onSubmit={continueNew} />
            }
          />
        ) : (
          <WizardAccessStep
            state={state}
            dispatch={dispatch}
            submitNote={
              state.client?.kind === "new"
                ? t("wizard.submitNoteNew")
                : t("wizard.submitNoteExisting")
            }
          />
        )}
      </IGRPWizard>
      {dialog}
    </div>
  );
}
