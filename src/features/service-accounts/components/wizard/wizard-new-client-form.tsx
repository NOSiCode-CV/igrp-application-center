"use client";

import { Form } from "@igrp/igrp-framework-react-design-system";
import type { UseFormReturn } from "react-hook-form";

import { OAuthClientFormSections } from "@/features/oauth-clients/components/oauth-client-form-sections";
import type { OAuthClientFormValues } from "@/features/oauth-clients/oauth-client-schemas";

/**
 * The form instance lives in the wizard so a 409 at submit can land on
 * clientId, and so its Continuar (the wizard footer) can submit it.
 */
export function WizardNewClientForm({
  form,
  onSubmit,
}: {
  form: UseFormReturn<OAuthClientFormValues>;
  /** Enter inside a field; the wizard footer runs the same handler. */
  onSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
}) {
  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={onSubmit}
        className="flex flex-col gap-4 rounded-lg border border-border"
      >
        <OAuthClientFormSections mode="create" grantTypesFixed />
      </form>
    </Form>
  );
}
