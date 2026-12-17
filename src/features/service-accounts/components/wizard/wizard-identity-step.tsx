"use client";

import {
  type Dispatch,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
} from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Checkbox,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  IGRPTextarea,
  Input,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

import type { WizardAction, WizardState } from "../../lib/wizard-state";
import {
  emptyIdentityValues,
  makeServiceAccountIdentitySchema,
  SERVICE_ACCOUNT_DESCRIPTION_MAX,
  type ServiceAccountIdentityValues,
} from "../../service-account-schemas";

export function WizardIdentityStep({
  state,
  dispatch,
  applicationLabel,
  clientActive,
  onDirtyChange,
  nextRef,
}: {
  state: WizardState;
  dispatch: Dispatch<WizardAction>;
  /**
   * The application's name (its code when unnamed), or "Sem aplicação".
   * Unset until a client is chosen: the account inherits it from the client.
   */
  applicationLabel?: string;
  /**
   * An existing OAuth Client's state. When set, the account follows it
   * (spec §6.1) and no "Ativa na criação" choice is offered.
   */
  clientActive?: boolean;
  /** Edits typed here but not yet confirmed with Continuar. */
  onDirtyChange?: (dirty: boolean) => void;
  /** The wizard's Continuar runs whatever the current step puts here. */
  nextRef: RefObject<(() => void | Promise<void>) | null>;
}) {
  const t = useTranslations("serviceAccounts");
  const tState = useTranslations("oauthClients.badge");
  const tv = useTranslations("serviceAccounts.validation");
  const identitySchema = useMemo(
    () => makeServiceAccountIdentitySchema(tv),
    [tv],
  );
  const form = useForm<ServiceAccountIdentityValues>({
    mode: "onTouched",
    resolver: zodResolver(identitySchema),
    // An unconfirmed draft wins over the confirmed values: it is newer.
    defaultValues:
      state.identityDraft ?? state.identity ?? emptyIdentityValues(),
  });
  const dirty = form.formState.isDirty;
  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);

  /* Leaving the step any way other than Continuar (Voltar, or a click in the
     step list) keeps what was typed, so coming back shows it again. */
  const dirtyRef = useRef(false);
  const submittedRef = useRef(false);
  dirtyRef.current = dirty;
  useEffect(
    () => () => {
      if (dirtyRef.current && !submittedRef.current) {
        dispatch({ type: "saveIdentityDraft", identity: form.getValues() });
      }
    },
    [dispatch, form],
  );

  const submit = form.handleSubmit((identity) => {
    submittedRef.current = true;
    dispatch({
      type: "setIdentity",
      identity:
        clientActive === undefined
          ? identity
          : { ...identity, active: clientActive },
    });
  });
  useEffect(() => {
    nextRef.current = submit;
  });

  return (
    <Form {...form}>
      <form noValidate className="flex flex-col gap-6" onSubmit={submit}>
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("shared.name")}</FormLabel>
              <FormControl>
                <Input {...field} autoComplete="off" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <IGRPTextarea
          name="description"
          label={t("shared.description")}
          maxLength={SERVICE_ACCOUNT_DESCRIPTION_MAX}
          showCounter
        />
        {applicationLabel ? (
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium">
              {t("shared.application")}
            </span>
            <span className="text-sm">{applicationLabel}</span>
            <span className="text-sm text-muted-foreground">
              {t("shared.inheritedApplication")}
            </span>
          </div>
        ) : null}
        {clientActive === undefined ? (
          <FormField
            control={form.control}
            name="active"
            render={({ field }) => (
              <FormItem className="flex items-center gap-3">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(c) => field.onChange(c === true)}
                  />
                </FormControl>
                <FormLabel className="font-normal">
                  {t("identityStep.activeOnCreate")}
                </FormLabel>
              </FormItem>
            )}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("identityStep.followsClient", {
              state: clientActive ? tState("active") : tState("inactive"),
            })}
          </p>
        )}
      </form>
    </Form>
  );
}
