"use client";

import { useMemo } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  IGRPAuthCardLayout,
  IGRPIcon,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

import {
  type InviteEmailFormArgs,
  makeInviteEmailFormSchema,
} from "../../user-schemas";
import { useInviteChrome, useInviteSteps } from "./use-invite-chrome";

interface InviteEmailStepProps {
  defaultEmail?: string;
  department?: string;
  error?: string;
  isSubmitting: boolean;
  onSubmit: (email: string) => void;
}

export function InviteEmailStep({
  defaultEmail,
  department,
  error,
  isSubmitting,
  onSubmit,
}: InviteEmailStepProps) {
  const t = useTranslations("users.invite.accept.emailStep");
  const chrome = useInviteChrome();
  const steps = useInviteSteps();
  const formatError = t("formatError");
  const schema = useMemo(
    () => makeInviteEmailFormSchema(formatError),
    [formatError],
  );
  const form = useForm<InviteEmailFormArgs>({
    resolver: zodResolver(schema),
    defaultValues: { email: defaultEmail ?? "" },
  });

  const handleSubmit = form.handleSubmit((values) => {
    onSubmit(values.email.trim());
  });

  const fieldInvalid = Boolean(error) || Boolean(form.formState.errors.email);

  return (
    <IGRPAuthCardLayout
      {...chrome}
      title={t("title")}
      description={
        department
          ? t("description", { department })
          : t("descriptionNoDepartment")
      }
      steps={steps}
      current="email"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
        <FieldGroup>
          <Field data-invalid={fieldInvalid || undefined}>
            <FieldLabel htmlFor="email">{t("emailLabel")}</FieldLabel>
            <InputGroup>
              <InputGroupAddon>
                <IGRPIcon iconName="Mail" aria-hidden="true" />
              </InputGroupAddon>
              <InputGroupInput
                id="email"
                type="email"
                autoComplete="email"
                spellCheck={false}
                placeholder={t("emailPlaceholder")}
                disabled={isSubmitting}
                aria-invalid={fieldInvalid}
                {...form.register("email")}
              />
            </InputGroup>
            <FieldDescription
              aria-live="polite"
              aria-atomic="true"
              className="text-destructive"
            >
              {form.formState.errors.email?.message ?? error ?? null}
            </FieldDescription>
          </Field>
        </FieldGroup>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <IGRPIcon
              iconName="LoaderCircle"
              data-icon="inline-start"
              className="animate-spin"
            />
          ) : null}
          {t("submit")}
        </Button>
      </form>
    </IGRPAuthCardLayout>
  );
}
