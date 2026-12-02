"use client";

import { useEffect } from "react";

import { IGRPInlineError } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { StatusAwareError } from "@/components/errors/status-aware-error";

export default function ServiceAccountsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("serviceAccounts.error");
  useEffect(() => {
    console.error("[service-accounts] segment error", error);
  }, [error]);

  return (
    <StatusAwareError
      error={error}
      fallback={
        <IGRPInlineError
          title={t("listTitle")}
          message={t("listMessage")}
          onRetry={reset}
        />
      }
    />
  );
}
