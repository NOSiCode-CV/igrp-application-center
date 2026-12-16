"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { useIGRPFormat } from "@igrp/framework-next/i18n/client";
import {
  Alert,
  AlertDescription,
  Badge,
  Button,
  Form,
  IGRPCard,
  IGRPCardAction,
  IGRPCardContent,
  IGRPCardHeader,
  IGRPCardTitle,
  IGRPDetailPage,
  type IGRPRowAction,
  IGRPUnsavedChangesBar,
  useIGRPLeaveGuard,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type { OAuthClientDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";
import { type Resolver, useForm } from "react-hook-form";

import { useApplications } from "@/features/applications/use-applications";
import { useLinkedServiceAccount } from "@/features/service-accounts/use-service-accounts";
import { useServerErrorMessage } from "@/i18n/server-error";
import { ROUTES } from "@/lib/constants";
import { HttpStatusError } from "@/lib/errors";
import { applyFieldErrors } from "@/lib/form-errors";

import {
  formatGrantTypes,
  formatSeconds,
  getDeleteBlockedReason,
} from "../lib/oauth-client-utils";
import {
  CLIENT_FIELD_RENAME,
  makeOAuthClientSchemas,
  type OAuthClientFormValues,
  toFormValues,
  toUpdateRequest,
} from "../oauth-client-schemas";
import { useOAuthClient, useUpdateOAuthClient } from "../use-oauth-clients";
import { OAuthClientActivationDialog } from "./oauth-client-activation-dialog";
import { ActiveBadge, ClientKindBadge } from "./oauth-client-badges";
import { OAuthClientDeleteDialog } from "./oauth-client-delete-dialog";
import {
  type ClientCredentialsLock,
  FormSection,
  OAuthClientFormSections,
} from "./oauth-client-form-sections";
import { OAuthClientRotateSecretDialog } from "./oauth-client-rotate-secret-dialog";
import { OAuthClientServiceAccountSection } from "./oauth-client-service-account-section";

const FORM_ID = "oauth-client-edit";

export function OAuthClientDetail({ id }: { id: string }) {
  const t = useTranslations("oauthClients");
  const tCommon = useTranslations("common.actions");
  const serverError = useServerErrorMessage();
  const tv = useTranslations("oauthClients.validation");
  const { formatDateTime } = useIGRPFormat();
  const { oauthClientFormSchema } = useMemo(
    () => makeOAuthClientSchemas(tv),
    [tv],
  );

  /** Record timestamps: date and time, "—" when absent or unparseable. */
  function formatTimestamp(value?: string) {
    if (!value || Number.isNaN(new Date(value).getTime())) return "—";
    return formatDateTime(new Date(value), {
      dateStyle: "long",
      timeStyle: "short",
    });
  }

  const router = useRouter();
  const { igrpToast } = useIGRPToast();
  const { data: client, isError, error, refetch } = useOAuthClient(id);
  const linked = useLinkedServiceAccount(id);
  const update = useUpdateOAuthClient();
  const [dialog, setDialog] = useState<
    "none" | "activation" | "delete" | "rotate"
  >("none");
  // Board T14: the detail reads first; «Editar» opens the form.
  const [editing, setEditing] = useState(false);

  const form = useForm<OAuthClientFormValues>({
    resolver: zodResolver(
      oauthClientFormSchema,
    ) as Resolver<OAuthClientFormValues>,
    defaultValues: client ? toFormValues(client) : undefined,
    mode: "onTouched",
  });

  // Re-seed after a refetch so the form's "clean" state matches the server —
  // but never while the user has unsaved edits (a refetch can land mid-edit:
  // every mutation invalidates ["oauth-clients"], including ones fired from
  // the danger zone while the name field is dirty). Read isDirty from inside
  // the effect rather than the deps array so this doesn't re-run per keystroke.
  useEffect(() => {
    if (client && !form.formState.isDirty) form.reset(toFormValues(client));
  }, [client, form]);

  // Leaving with unsaved edits asks first (spec §4.5): links, Back and unload.
  const isDirty = form.formState.isDirty;
  const { dialog: leaveDialog, confirmLeave } = useIGRPLeaveGuard(isDirty, {
    description: t("create.leaveDescription"),
  });

  if (!client) {
    return (
      <IGRPDetailPage
        back={{ href: ROUTES.OAUTH_CLIENTS, label: t("detail.back") }}
        entity={{ title: t("meta.detailFallback") }}
        status={
          !isError
            ? "loading"
            : error instanceof HttpStatusError && error.status === 404
              ? "not-found"
              : "error"
        }
        loadingLabel={t("detail.loading")}
        notFound={{
          title: t("detail.notFoundTitle"),
          description: t("detail.notFoundDescription"),
        }}
        error={{ message: t("detail.loadError"), onRetry: () => refetch() }}
      />
    );
  }

  async function onSubmit(values: OAuthClientFormValues) {
    if (!client) return;
    const result = await update.mutateAsync({
      id,
      request: toUpdateRequest(client, values),
    });
    if (!result.success) {
      const marked = applyFieldErrors(
        form,
        result.fieldErrors,
        CLIENT_FIELD_RENAME,
      );
      igrpToast({
        id: "oauth-clients.update",
        type: "error",
        title: t("detail.saveErrorTitle"),
        description: serverError(
          marked ? (result.fieldSummary ?? result.error) : result.error,
        ),
      });
      return;
    }
    // Reset from the response, not the (stale) refetch: makes the new values
    // the clean baseline immediately, so the save bar disappears without
    // waiting on the invalidated query to land.
    form.reset(toFormValues(result.data));
    setEditing(false);
    igrpToast({
      id: "oauth-clients.update",
      type: "success",
      title: t("detail.savedTitle"),
      description: result.data.clientName || result.data.clientId,
    });
  }

  // Unknown link state (SA list loading or failed) fails safe: delete and
  // activation are blocked and client_credentials/application stay locked,
  // as if a service account were linked.
  const linkUnknown = !linked.account && (linked.isLoading || linked.isError);
  const deleteBlockedReason = getDeleteBlockedReason(
    t,
    linked.account,
    linkUnknown,
  );
  const clientCredentialsLock: ClientCredentialsLock | undefined =
    linked.account
      ? { accountName: linked.account.name }
      : linkUnknown
        ? { unknown: true }
        : undefined;

  const name = client.clientName || client.clientId;
  // Activation and delete sit in the header's ⋯ menu (DS: destructive actions
  // live there), not in a danger zone the board does not have.
  const secondaryActions: IGRPRowAction[] = [
    {
      id: "toggle-active",
      label: client.active ? t("actions.deactivate") : t("actions.activate"),
      iconName: client.active ? "Lock" : "CircleCheck",
      tone: client.active ? "destructive" : "default",
      disabled: linkUnknown,
      disabledReason: linkUnknown ? t("linkUnknown") : undefined,
      onSelect: () => setDialog("activation"),
    },
    {
      id: "delete",
      label: t("actions.delete"),
      iconName: "Trash",
      tone: "destructive",
      // As in the list: only offered when it can succeed.
      hidden: !!deleteBlockedReason,
      onSelect: () => setDialog("delete"),
    },
  ];

  return (
    <IGRPDetailPage
      back={{ href: ROUTES.OAUTH_CLIENTS, label: t("detail.back") }}
      entity={{
        title: name,
        status: (
          <>
            <ActiveBadge active={client.active} />
            <ClientKindBadge grantTypes={client.grantTypes} />
          </>
        ),
        identifier: {
          label: t("secret.clientId"),
          value: client.clientId,
          copyable: true,
        },
        actions: editing ? (
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              if (!(await confirmLeave())) return;
              form.reset(toFormValues(client));
              setEditing(false);
            }}
          >
            {t("actions.cancel")}
          </Button>
        ) : (
          <Button type="button" onClick={() => setEditing(true)}>
            {tCommon("edit")}
          </Button>
        ),
        secondaryActions,
      }}
      status="ready"
    >
      {/* shortcut: the header's ⋯ menu does not show disabledReason; say it here until the DS does. */}
      {linkUnknown ? (
        <p className="text-sm text-muted-foreground">{t("linkUnknown")}</p>
      ) : null}
      {linked.duplicate ? (
        <Alert variant="destructive">
          <AlertDescription>{t("detail.duplicateAccounts")}</AlertDescription>
        </Alert>
      ) : null}

      {editing ? (
        <Form {...form}>
          <form
            id={FORM_ID}
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
            className="rounded-xl border border-border bg-card"
          >
            <OAuthClientFormSections
              mode="edit"
              lockClientCredentials={clientCredentialsLock}
            >
              <OAuthClientServiceAccountSection
                clientId={client.id}
                savedWithClientCredentials={client.grantTypes.includes(
                  "client_credentials",
                )}
              />
              <FormSection
                id="sec-record"
                title={t("detail.recordTitle")}
                description={t("detail.recordDescription")}
              >
                <dl className="grid gap-4 text-sm sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <dt className="font-medium">{t("detail.createdAt")}</dt>
                    <dd className="text-muted-foreground">
                      {formatTimestamp(client.createdAt)}
                    </dd>
                  </div>
                  <div className="flex flex-col gap-1">
                    <dt className="font-medium">{t("detail.updatedAt")}</dt>
                    <dd className="text-muted-foreground">
                      {formatTimestamp(client.updatedAt)}
                    </dd>
                  </div>
                </dl>
              </FormSection>
            </OAuthClientFormSections>
          </form>
        </Form>
      ) : (
        <ClientSummary client={client} onRotate={() => setDialog("rotate")} />
      )}

      {isDirty ? (
        <IGRPUnsavedChangesBar
          dirty
          formId={FORM_ID}
          pending={update.isPending}
          submitLabel={t("actions.saveChanges")}
          onCancel={() => {
            form.reset(toFormValues(client));
            setEditing(false);
          }}
        />
      ) : null}

      {dialog === "activation" ? (
        <OAuthClientActivationDialog
          client={client}
          linkedAccount={linked.account}
          open
          onOpenChange={(o) => !o && setDialog("none")}
        />
      ) : null}
      {dialog === "rotate" ? (
        <OAuthClientRotateSecretDialog
          client={client}
          linkedAccountName={linked.account?.name}
          open
          onOpenChange={(o) => !o && setDialog("none")}
        />
      ) : null}
      {dialog === "delete" ? (
        <OAuthClientDeleteDialog
          client={client}
          open
          onOpenChange={(o) => !o && setDialog("none")}
          onDeleted={() => router.push(ROUTES.OAUTH_CLIENTS)}
        />
      ) : null}
      {leaveDialog}
    </IGRPDetailPage>
  );
}

/** Board T14: «Configuração», «Segredo do cliente» and the redirect URIs. */
function ClientSummary({
  client,
  onRotate,
}: {
  client: OAuthClientDTO;
  onRotate: () => void;
}) {
  const t = useTranslations("oauthClients");
  const tCells = useTranslations("accounts.cells");
  const { data: applications = [] } = useApplications();
  const code = client.applicationCode;
  const application = code
    ? (applications.find((a) => a.code === code)?.name ?? code)
    : tCells("noApplication");
  const access = formatSeconds(t, client.accessTokenTtl);
  const refresh = client.grantTypes.includes("refresh_token")
    ? formatSeconds(t, client.refreshTokenTtl)
    : "";
  const ttl = [
    access && t("detail.ttlAccess", { value: access }),
    refresh && t("detail.ttlRefresh", { value: refresh }),
  ]
    .filter(Boolean)
    .join(" · ");
  const rows: { label: string; value: ReactNode }[] = [
    {
      label: t("detail.grantTypes"),
      value: formatGrantTypes(t, client.grantTypes, "grantLabels"),
    },
    {
      label: t("form.scopesTitle"),
      value: (
        <ul className="flex flex-wrap gap-1.5">
          {client.scopes.map((scope) => (
            <li key={scope}>
              <Badge variant="secondary" className="font-mono">
                {scope}
              </Badge>
            </li>
          ))}
        </ul>
      ),
    },
    { label: t("form.ttlTitle"), value: ttl || "—" },
    { label: t("form.application"), value: application },
  ];
  return (
    <div className="flex flex-col gap-6">
      {/* Board T14: Configuração and the secret side by side from lg, 2:1. */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <IGRPCard role="region" aria-labelledby="client-config">
          <IGRPCardHeader>
            <IGRPCardTitle id="client-config" role="heading" aria-level={2}>
              {t("detail.configTitle")}
            </IGRPCardTitle>
          </IGRPCardHeader>
          <IGRPCardContent>
            <dl className="grid gap-4 text-sm sm:grid-cols-[200px_minmax(0,1fr)]">
              {rows.map((row) => (
                <div key={row.label} className="contents">
                  <dt className="font-medium">{row.label}</dt>
                  <dd className="text-muted-foreground">{row.value}</dd>
                </div>
              ))}
            </dl>
          </IGRPCardContent>
        </IGRPCard>

        <IGRPCard role="region" aria-labelledby="client-secret">
          <IGRPCardHeader>
            <IGRPCardTitle id="client-secret" role="heading" aria-level={2}>
              {t("secret.label")}
            </IGRPCardTitle>
            <IGRPCardAction>
              <Button type="button" variant="outline" onClick={onRotate}>
                {t("actions.rotateSecret")}
              </Button>
            </IGRPCardAction>
          </IGRPCardHeader>
          <IGRPCardContent>
            {/* D6: the API gives no secret expiry nor last use, so only the value row is shown. */}
            <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[minmax(0,7rem)_minmax(0,1fr)]">
              <dt className="font-medium">{t("detail.secretValue")}</dt>
              <dd className="text-muted-foreground">
                {t("detail.secretDescription")}
              </dd>
            </dl>
          </IGRPCardContent>
        </IGRPCard>
      </div>

      {client.grantTypes.includes("authorization_code") ? (
        <IGRPCard role="region" aria-labelledby="client-redirects">
          <IGRPCardHeader>
            <IGRPCardTitle id="client-redirects" role="heading" aria-level={2}>
              {t("form.redirectsTitle")}
            </IGRPCardTitle>
          </IGRPCardHeader>
          <IGRPCardContent>
            {client.redirectUris.length > 0 ? (
              <ul className="flex flex-col gap-1 font-mono text-sm">
                {client.redirectUris.map((uri) => (
                  <li key={uri}>{uri}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">—</p>
            )}
          </IGRPCardContent>
        </IGRPCard>
      ) : null}
    </div>
  );
}
