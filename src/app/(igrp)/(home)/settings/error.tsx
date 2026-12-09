"use client";

import { useEffect } from "react";

import { IGRPInlineError } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { StatusAwareError } from "@/components/errors/status-aware-error";
import { useErrorMessage } from "@/i18n/server-error";

export default function SettingsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("settings");
  const errorMessage = useErrorMessage();
  useEffect(() => {
    console.error("[settings] segment error", error);
  }, [error]);

  return (
    <StatusAwareError
      error={error}
      fallback={
        <IGRPInlineError
          title={t("loadError")}
          message={errorMessage(error)}
          onRetry={reset}
        />
      }
    />
  );
}
