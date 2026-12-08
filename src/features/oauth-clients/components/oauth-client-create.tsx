"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Form,
  IGRPFormPage,
  IGRPIcon,
  IGRPLink,
  IGRPPageHeader,
  useIGRPLeaveGuard,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type { OAuthClientDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";
import { type Resolver, useForm } from "react-hook-form";

import { SensitiveValueDisclosure } from "@/components/sensitive-value-disclosure";
import { useServerErrorMessage } from "@/i18n/server-error";
import { ROUTES } from "@/lib/constants";
import { applyFieldErrors } from "@/lib/form-errors";

import {
  CLIENT_FIELD_RENAME,
  emptyOAuthClientFormValues,
  makeOAuthClientSchemas,
  type OAuthClientFormValues,
  toCreateRequest,
} from "../oauth-client-schemas";
import { useCreateOAuthClient } from "../use-oauth-clients";
import { OAuthClientFormSections } from "./oauth-client-form-sections";

const FORM_ID = "oauth-client-create-form";

export function OAuthClientCreate() {
  const t = useTranslations("oauthClients");
  const serverError = useServerErrorMessage();
  const tv = useTranslations("oauthClients.validation");
  const { oauthClientFormSchema } = useMemo(
    () => makeOAuthClientSchemas(tv),
    [tv],
  );
  const router = useRouter();
  const { igrpToast } = useIGRPToast();
  const create = useCreateOAuthClient();
  // The secret lives only here: never in the query cache or the URL.
  const [created, setCreated] = useState<OAuthClientDTO | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const { reset: resetCreate } = create;
  useEffect(() => () => resetCreate(), [resetCreate]);
  const submitting = create.isPending;

  const form = useForm<OAuthClientFormValues>({
    resolver: zodResolver(
      oauthClientFormSchema,
    ) as Resolver<OAuthClientFormValues>,
    defaultValues: emptyOAuthClientFormValues(),
    mode: "onTouched",
  });

  // Defaults don't count: isDirty compares against them, so only real input
  // asks before leaving. IGRPFormPage guards links, Back and unload while dirty.
  const isDirty = form.formState.isDirty;

  async function onSubmit(values: OAuthClientFormValues) {
    const result = await create.mutateAsync(toCreateRequest(values));
    if (result.success) {
      setCreated(result.data);
      // The secret now lives only in `created`; drop it from the MutationCache.
      resetCreate();
      return;
    }
    if (result.status === 409) {
      form.setError(
        "clientId",
        { message: t("create.conflict") },
        { shouldFocus: true },
      );
      return;
    }
    const marked = applyFieldErrors(
      form,
      result.fieldErrors,
      CLIENT_FIELD_RENAME,
    );
    igrpToast({
      id: "oauth-clients.create",
      type: "error",
      title: t("create.errorTitle"),
      description: serverError(
        marked ? (result.fieldSummary ?? result.error) : result.error,
      ),
    });
  }

  if (created) {
    // Same h1 and way back as the form; CreatedResult's guard catches the link.
    return (
      <div className="flex flex-col gap-4">
        <IGRPLink
          href={ROUTES.OAUTH_CLIENTS}
          iconName="ArrowLeft"
          size="sm"
          underline="none"
          className="self-start text-muted-foreground"
        >
          {t("create.back")}
        </IGRPLink>
        <IGRPPageHeader title={t("create.title")} />
        <CreatedResult
          client={created}
          confirmed={confirmed}
          onConfirmedChange={setConfirmed}
          onDone={() => router.push(`${ROUTES.OAUTH_CLIENTS}/${created.id}`)}
        />
      </div>
    );
  }

  return (
    <IGRPFormPage
      title={t("create.title")}
      description={t("create.noteInfo")}
      back={{ href: ROUTES.OAUTH_CLIENTS, label: t("create.back") }}
      formId={FORM_ID}
      dirty={isDirty}
      pending={submitting}
      submitLabel={t("create.submit")}
      pendingLabel={t("create.submitting")}
      onCancel={() => router.push(ROUTES.OAUTH_CLIENTS)}
      leaveDescription={t("create.leaveDescription")}
    >
      <Form {...form}>
        <form
          id={FORM_ID}
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="rounded-xl border border-border bg-card"
        >
          <OAuthClientFormSections mode="create" />
        </form>
      </Form>
    </IGRPFormPage>
  );
}

function CreatedResult({
  client,
  confirmed,
  onConfirmedChange,
  onDone,
}: {
  client: OAuthClientDTO;
  confirmed: boolean;
  onConfirmedChange: (confirmed: boolean) => void;
  onDone: () => void;
}) {
  const t = useTranslations("oauthClients");
  const secret = client.clientSecret;
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => titleRef.current?.focus(), []);
  // shortcut: reads DS-private __igrpLeaveGuard and waits for the old guard's back(); remove when useIGRPLeaveGuard handles a guard armed during another's teardown.
  // The form page's guard disarms once `pending` is true (or on unmount) and
  // undoes its history trap with an async back(). A guard armed before that
  // popstate would read it as the user pressing Back, so arm only after it.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!window.history.state?.__igrpLeaveGuard) {
      setSettled(true);
      return;
    }
    const arm = () => setSettled(true);
    window.addEventListener("popstate", arm, { once: true });
    return () => window.removeEventListener("popstate", arm);
  }, []);
  // In-app links, Back and unload would lose the one-time secret.
  const { dialog } = useIGRPLeaveGuard(settled && !!secret && !confirmed, {
    description: t("create.secretLeave"),
  });
  const rich = {
    id: (chunks: ReactNode) => (
      <span className="font-mono text-foreground">{chunks}</span>
    ),
  };
  return (
    <div className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6">
      <div className="flex flex-col gap-1.5">
        <h2
          ref={titleRef}
          tabIndex={-1}
          className="text-lg font-semibold outline-none"
        >
          {t("create.doneTitle")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t.rich(
            secret ? "create.doneWithSecret" : "create.doneWithoutSecret",
            {
              clientId: client.clientId,
              ...rich,
            },
          )}
        </p>
      </div>
      {secret ? (
        <>
          <div
            role="note"
            className="flex gap-3 rounded-lg bg-warning-subtle p-3.5 text-warning-subtle-foreground"
          >
            <IGRPIcon
              iconName="TriangleAlert"
              className="mt-0.5 size-4.5 shrink-0"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-0.5">
              <strong className="font-semibold">
                {t("secret.warningTitle")}
              </strong>
              <span className="text-sm">{t("secret.warningBody")}</span>
            </div>
          </div>
          <SensitiveValueDisclosure
            label={t("secret.label")}
            confirmationLabel={t("secret.confirmLabel")}
            value={secret}
            onConfirmedChange={onConfirmedChange}
          />
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {t("create.rotateHint")}
            </p>
            <Button type="button" disabled={!confirmed} onClick={onDone}>
              {t("create.finish")}
            </Button>
          </div>
        </>
      ) : (
        <div className="flex justify-end">
          <Button type="button" onClick={onDone}>
            {t("create.finish")}
          </Button>
        </div>
      )}
      {dialog}
    </div>
  );
}
