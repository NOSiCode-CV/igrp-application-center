"use client";

import { useEffect } from "react";

import { IGRPInlineError } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { StatusAwareError } from "@/components/errors/status-aware-error";
import { useErrorMessage } from "@/i18n/server-error";

export default function ApplicationDetailsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const errorMessage = useErrorMessage();
  const t = useTranslations("applications.details");
  useEffect(() => {
    console.error("[applications/:code] segment error", error);
  }, [error]);

  return (
    <StatusAwareError
      error={error}
      fallback={
        <IGRPInlineError
          title={t("loadErrorTitle")}
          message={errorMessage(error)}
          onRetry={reset}
        />
      }
    />
  );
}
