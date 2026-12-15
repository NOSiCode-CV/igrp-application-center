"use client";

import { useState } from "react";

import {
  IGRPAlertDialog,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type { ServiceAccountDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { useServerErrorMessage } from "@/i18n/server-error";

import { useSetServiceAccountActive } from "../use-service-accounts";

const STEP_KEY = {
  client: "stepClient",
  serviceAccount: "stepServiceAccount",
} as const;

export function ServiceAccountActivationDialog({
  account,
  open,
  onOpenChange,
}: {
  account: ServiceAccountDTO;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("serviceAccounts");
  const serverError = useServerErrorMessage();
  const { igrpToast } = useIGRPToast();
  const mutation = useSetServiceAccountActive(account.id);
  // Frozen at open: a refetch mid-dialog must not flip the action.
  const [activate] = useState(() => !account.active);

  async function confirm() {
    const result = await mutation.mutateAsync({
      id: account.id,
      active: activate,
    });
    if (result.success) {
      igrpToast({
        id: "service-accounts.activation",
        type: "success",
        title: activate
          ? t("activation.toastActivated")
          : t("activation.toastDeactivated"),
        description: account.name,
      });
      onOpenChange(false);
      return;
    }
    igrpToast({
      id: "service-accounts.activation",
      type: "error",
      title: t(
        activate ? "activation.errorActivate" : "activation.errorDeactivate",
        { step: t(`activation.${STEP_KEY[result.failedStep]}`) },
      ),
      description: t("activation.retry", { error: serverError(result.error) }),
    });
    throw new Error(result.error);
  }

  return (
    <IGRPAlertDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t(
        activate ? "activation.titleActivate" : "activation.titleDeactivate",
        { name: account.name },
      )}
      description={t(
        activate ? "activation.descActivate" : "activation.descDeactivate",
        { name: account.name, clientId: account.clientId },
      )}
      onAction={confirm}
      actionLabel={
        activate
          ? t("activation.confirmActivate")
          : t("activation.confirmDeactivate")
      }
      cancelLabel={t("shared.cancel")}
      iconName={activate ? "CircleCheck" : "Lock"}
      variant="primary"
    />
  );
}
