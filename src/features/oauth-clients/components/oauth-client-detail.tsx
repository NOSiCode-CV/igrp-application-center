"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { useIGRPFormat } from "@igrp/framework-next/i18n/client";
import {
  Alert,
  AlertDescription,
  Button,
  Form,
  IGRPDetailPage,
  IGRPUnsavedChangesBar,
  useIGRPLeaveGuard,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";
import { type Resolver, useForm } from "react-hook-form";

import { useLinkedServiceAccount } from "@/features/service-accounts/use-service-accounts";
import { useServerErrorMessage } from "@/i18n/server-error";
import { ROUTES } from "@/lib/constants";
import { HttpStatusError } from "@/lib/errors";
import { applyFieldErrors } from "@/lib/form-errors";

import { getDeleteBlockedReason } from "../lib/oauth-client-utils";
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
  const { dialog: leaveDialog } = useIGRPLeaveGuard(isDirty, {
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

  return (
    <IGRPDetailPage
      back={{ href: ROUTES.OAUTH_CLIENTS, label: t("detail.back") }}
      entity={{
        title: client.clientName || client.clientId,
        status: (
          <>
            <ActiveBadge active={client.active} />
            <ClientKindBadge grantTypes={client.grantTypes} />
          </>
        ),
        identifier: {
          label: "Client ID",
          value: client.clientId,
          copyable: true,
        },
      }}
      status="ready"
    >
      {linked.duplicate ? (
        <Alert variant="destructive">
          <AlertDescription>{t("detail.duplicateAccounts")}</AlertDescription>
        </Alert>
      ) : null}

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

      <section aria-labelledby="danger-zone" className="flex flex-col gap-3">
        <h3
          id="danger-zone"
          className="text-base font-semibold text-destructive"
        >
          {t("detail.dangerZone")}
        </h3>
        <div className="flex flex-col divide-y divide-destructive/20 rounded-xl border border-destructive/30 bg-card">
          <div className="flex items-center gap-6 p-5">
            <div className="flex flex-1 flex-col gap-1">
              <span className="font-medium">{t("actions.rotateSecret")}</span>
              <span className="text-sm text-muted-foreground">
                {t("detail.rotateDescription")}
              </span>
            </div>
            <Button
              variant="outline"
              className="text-destructive"
              onClick={() => setDialog("rotate")}
            >
              {t("actions.rotateSecret")}
            </Button>
          </div>
          <div className="flex items-center gap-6 p-5">
            <div className="flex flex-1 flex-col gap-1">
              <span className="font-medium">
                {client.active
                  ? t("activation.titleDeactivate", {
                      name: client.clientName || client.clientId,
                    })
                  : t("activation.titleActivate")}
              </span>
              <span className="text-sm text-muted-foreground">
                {linkUnknown
                  ? t("linkUnknown")
                  : client.active
                    ? linked.account
                      ? t("detail.deactivateLinked", {
                          name: linked.account.name,
                        })
                      : t("activation.descDeactivate")
                    : t("activation.descActivate")}
              </span>
            </div>
            <Button
              variant={client.active ? "outline" : "default"}
              className={client.active ? "text-destructive" : undefined}
              disabled={linkUnknown}
              onClick={() => setDialog("activation")}
            >
              {client.active ? t("actions.deactivate") : t("actions.activate")}
            </Button>
          </div>
          <div className="flex items-center gap-6 p-5">
            <div className="flex flex-1 flex-col gap-1">
              <span className="font-medium">{t("detail.deleteTitle")}</span>
              <span className="text-sm text-muted-foreground">
                {deleteBlockedReason ?? t("detail.deleteDescription")}
              </span>
            </div>
            <Button
              variant="destructive"
              disabled={!!deleteBlockedReason}
              onClick={() => setDialog("delete")}
            >
              {t("actions.delete")}
            </Button>
          </div>
        </div>
      </section>

      {isDirty ? (
        <IGRPUnsavedChangesBar
          dirty
          formId={FORM_ID}
          pending={update.isPending}
          submitLabel={t("actions.saveChanges")}
          onCancel={() => form.reset(toFormValues(client))}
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
