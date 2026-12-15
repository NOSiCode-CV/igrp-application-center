"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import {
  Checkbox,
  cn,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  IGRPCombobox,
  IGRPIcon,
  IGRPRadioGroup,
  IGRPTagInput,
  IGRPTextarea,
  Input,
  useFormField,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";
import { Controller, useFormContext, useWatch } from "react-hook-form";

import { useApplications } from "@/features/applications/use-applications";

import {
  type ClientKind,
  formatSeconds,
  GRANT_TYPES,
  getClientKind,
} from "../lib/oauth-client-utils";
import {
  DEFAULT_MACHINE_SCOPES,
  DEFAULT_WEB_SCOPES,
  type OAuthClientFormValues,
} from "../oauth-client-schemas";

const sameScopes = (scopes: readonly string[], defaults: readonly string[]) =>
  scopes.length === defaults.length &&
  defaults.every((s) => scopes.includes(s));

export function FormSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid grid-cols-[minmax(0,1fr)] gap-6 p-6 md:grid-cols-[280px_minmax(0,1fr)] md:gap-12 md:p-8"
    >
      <div className="flex flex-col gap-1.5">
        <h3 id={id} className="text-base font-semibold">
          {title}
        </h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="flex max-w-2xl flex-col gap-5">{children}</div>
    </section>
  );
}

const TTL_FIELDS = [
  { name: "accessTokenTtl", labelKey: "ttlAccessToken" },
  { name: "refreshTokenTtl", labelKey: "ttlRefreshToken" },
  { name: "authorizationCodeTtl", labelKey: "ttlAuthorizationCode" },
] as const;

export type ClientCredentialsLock = { accountName: string } | { unknown: true };

function GrantTypesFieldset({ children }: { children: ReactNode }) {
  const { error, formMessageId } = useFormField();
  return (
    <fieldset
      className="grid gap-3 sm:grid-cols-2"
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? formMessageId : undefined}
    >
      {children}
    </fieldset>
  );
}

export function OAuthClientFormSections({
  mode,
  lockClientCredentials,
  grantTypesFixed,
  children,
}: {
  mode: "create" | "edit";
  lockClientCredentials?: ClientCredentialsLock;
  grantTypesFixed?: boolean;
  children?: ReactNode;
}) {
  const t = useTranslations("oauthClients");
  const rejectSpaces = (text: string) =>
    /\s/.test(text) ? t("validation.noWhitespace") : undefined;
  const lockHelp = (linked: (name: string) => string) =>
    lockClientCredentials
      ? "accountName" in lockClientCredentials
        ? linked(lockClientCredentials.accountName)
        : t("linkUnknown")
      : null;
  const grantLockHelp = lockHelp((name) => t("form.grantLocked", { name }));
  const applicationLockHelp = lockHelp((name) =>
    t("form.applicationLocked", { name }),
  );
  const form = useFormContext<OAuthClientFormValues>();
  const grantTypes = useWatch({ control: form.control, name: "grantTypes" });
  const ttls = useWatch({
    control: form.control,
    name: ["accessTokenTtl", "refreshTokenTtl", "authorizationCodeTtl"],
  });
  const { data: applications = [] } = useApplications();
  const usesRedirects = grantTypes.includes("authorization_code");
  // Board T13: on create the admin first picks the client type; a machine
  // client has client_credentials only, so there is nothing to choose.
  const [kind, setKind] = useState<ClientKind>(() =>
    getClientKind(form.getValues("grantTypes")),
  );
  const pickKind = mode === "create" && !grantTypesFixed;
  const grantsFixed = grantTypesFixed || (pickKind && kind === "machine");
  const machineOnly =
    grantTypes.length === 1 && grantTypes[0] === "client_credentials";

  const applicationFieldRef = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    applicationFieldRef.current
      ?.querySelector('[role="combobox"]')
      ?.setAttribute("aria-label", t("form.application"));
  });

  function syncScopeDefaults(
    prev: OAuthClientFormValues["grantTypes"],
    next: OAuthClientFormValues["grantTypes"],
  ) {
    if (mode !== "create") return;
    // Only untouched defaults follow the grant choice; typed scopes stay.
    const scopes = form.getValues("scopes");
    const toMachine = next.length === 1 && next[0] === "client_credentials";
    if (
      toMachine &&
      (scopes.length === 0 || sameScopes(scopes, DEFAULT_WEB_SCOPES))
    ) {
      form.setValue("scopes", [...DEFAULT_MACHINE_SCOPES], {
        shouldDirty: true,
      });
    } else if (
      next.includes("authorization_code") &&
      !prev.includes("authorization_code") &&
      (scopes.length === 0 || sameScopes(scopes, DEFAULT_MACHINE_SCOPES))
    ) {
      form.setValue("scopes", [...DEFAULT_WEB_SCOPES], { shouldDirty: true });
    }
  }

  function changeKind(next: ClientKind) {
    setKind(next);
    const prev = form.getValues("grantTypes");
    const grants: OAuthClientFormValues["grantTypes"] =
      next === "machine"
        ? ["client_credentials"]
        : ["authorization_code", "refresh_token"];
    form.setValue("grantTypes", grants, { shouldDirty: true });
    syncScopeDefaults(prev, grants);
  }

  return (
    <div className="flex flex-col divide-y divide-border">
      <FormSection
        id="sec-basic"
        title={t("form.basicTitle")}
        description={t("form.basicDescription")}
      >
        {mode === "create" ? (
          <FormField
            control={form.control}
            name="clientId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("form.clientIdRequired")}</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    className="font-mono"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </FormControl>
                <FormDescription>
                  {t("form.clientIdHelpCreate")}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : null}
        <FormField
          control={form.control}
          name="clientName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("form.name")}</FormLabel>
              <FormControl>
                <Input {...field} autoComplete="off" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <IGRPTextarea
          name="description"
          label={t("form.description")}
          maxLength={140}
          showCounter
        />
        <fieldset
          ref={applicationFieldRef}
          disabled={!!applicationLockHelp}
          className="m-0 min-w-0 border-0 p-0"
        >
          <IGRPCombobox
            name="applicationCode"
            label={t("form.application")}
            placeholder={t("form.applicationPlaceholder")}
            searchText={t("form.applicationSearch")}
            selectLabel={t("form.applicationEmpty")}
            disabled={!!applicationLockHelp}
            options={applications.map((app) => ({
              value: app.code,
              label: app.name || app.code,
            }))}
            helperText={
              applicationLockHelp ? undefined : t("form.applicationHelp")
            }
          />
          {/* shortcut: IGRPCombobox has no disabledReason and hides helperText while disabled; drop this once the DS adds it. */}
          {applicationLockHelp ? (
            <p className="mt-1.5 text-sm text-muted-foreground">
              {applicationLockHelp}
            </p>
          ) : null}
        </fieldset>
      </FormSection>

      <FormSection
        id="sec-grants"
        title={t("form.grantsTitle")}
        description={t("form.grantsDescription")}
      >
        {pickKind ? (
          <IGRPRadioGroup
            variant="card"
            label={t("form.kindLabel")}
            required
            value={kind}
            onValueChange={(v) => changeKind(v as ClientKind)}
            options={[
              {
                value: "web",
                label: t("kind.web"),
                description: t("form.kindWebHelp"),
              },
              {
                value: "machine",
                label: t("kind.machine"),
                description: t("form.kindMachineHelp"),
              },
            ]}
          />
        ) : null}
        {grantsFixed ? (
          <div className="flex items-start gap-3 rounded-lg border border-foreground p-3.5 ring-1 ring-foreground">
            <IGRPIcon
              iconName="Lock"
              className="mt-0.5 size-4"
              aria-hidden="true"
            />
            <span className="flex flex-col gap-1">
              <span className="text-sm font-medium">
                {t("grantLabels.clientCredentials")}
              </span>
              <span className="text-sm text-muted-foreground">
                {t("form.grantMachineOnly")}
              </span>
            </span>
          </div>
        ) : (
          <FormField
            control={form.control}
            name="grantTypes"
            render={({ field }) => (
              <FormItem>
                <GrantTypesFieldset>
                  <legend className="sr-only">{t("form.grantsTitle")}</legend>
                  {GRANT_TYPES.map((grant) => {
                    const checked = field.value.includes(grant.value);
                    const locked =
                      grant.value === "client_credentials" && !!grantLockHelp;
                    const inputId = `grant-${grant.value}`;
                    return (
                      <label
                        key={grant.value}
                        htmlFor={inputId}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-lg border p-3.5",
                          checked
                            ? "border-foreground ring-1 ring-foreground"
                            : "border-input",
                          locked && "cursor-not-allowed",
                        )}
                      >
                        <Checkbox
                          id={inputId}
                          checked={checked}
                          disabled={locked}
                          aria-describedby={`${inputId}-help`}
                          onCheckedChange={(on) => {
                            const next =
                              on === true
                                ? [...field.value, grant.value]
                                : field.value.filter((g) => g !== grant.value);
                            field.onChange(next);
                            syncScopeDefaults(field.value, next);
                          }}
                        />
                        <span className="flex flex-col gap-1">
                          <span className="text-sm font-medium">
                            {t(`grantLabels.${grant.descriptionKey}`)}
                          </span>
                          <span
                            id={`${inputId}-help`}
                            className="text-sm text-muted-foreground"
                          >
                            {locked
                              ? grantLockHelp
                              : t(`grants.${grant.descriptionKey}`)}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </GrantTypesFieldset>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
      </FormSection>

      {usesRedirects ? (
        <FormSection
          id="sec-redirects"
          title={t("form.redirectsTitle")}
          description={t("form.redirectsDescription")}
        >
          <Controller
            control={form.control}
            name="redirectUris"
            render={({ field, fieldState }) => (
              // shortcut: IGRPTagInput has no commitOnBlur (typed text lost on submit) and no paste split; drop the Enter hint when the DS adds them.
              <IGRPTagInput
                name="redirectUris"
                label={t("form.redirectsLabel")}
                value={field.value}
                onValueChange={field.onChange}
                placeholder={t("form.redirectsPlaceholder")}
                helperText={t("form.redirectsHelp")}
                error={fieldState.error?.message}
                validate={rejectSpaces}
              />
            )}
          />
        </FormSection>
      ) : null}

      <FormSection
        id="sec-scopes"
        title={t("form.scopesTitle")}
        description={t("form.scopesDescription")}
      >
        <Controller
          control={form.control}
          name="scopes"
          render={({ field, fieldState }) => (
            // shortcut: IGRPTagInput has no commitOnBlur (typed text lost on submit) and no paste split; drop the Enter hint when the DS adds them.
            <IGRPTagInput
              name="scopes"
              label={
                grantTypesFixed
                  ? t("form.scopesInitial")
                  : t("form.scopesTitle")
              }
              value={field.value}
              onValueChange={field.onChange}
              placeholder={t("form.scopesPlaceholder")}
              helperText={
                grantTypesFixed
                  ? t("form.scopesHelpWizard")
                  : machineOnly
                    ? t("form.scopesHelpMachine")
                    : t("form.scopesHelp")
              }
              required
              validate={rejectSpaces}
              error={fieldState.error?.message}
            />
          )}
        />
      </FormSection>

      <FormSection
        id="sec-ttl"
        title={t("form.ttlTitle")}
        description={t("form.ttlDescription")}
      >
        <div className="flex flex-col gap-4">
          {TTL_FIELDS.map((ttl, i) => (
            <FormField
              key={ttl.name}
              control={form.control}
              name={ttl.name}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t(`form.${ttl.labelKey}`)}</FormLabel>
                  <div className="flex items-center gap-2">
                    <FormControl>
                      <Input
                        inputMode="numeric"
                        value={field.value ?? ""}
                        onChange={(e) => {
                          const raw = e.target.value.trim();
                          field.onChange(raw === "" ? undefined : Number(raw));
                        }}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <span className="text-sm text-muted-foreground">
                      {t("form.seconds")}
                    </span>
                  </div>
                  <FormDescription aria-live="polite">
                    {formatSeconds(t, ttls[i])
                      ? t("form.ttlEquals", {
                          value: formatSeconds(t, ttls[i]),
                        })
                      : " "}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}
        </div>
      </FormSection>
      {children}
    </div>
  );
}
