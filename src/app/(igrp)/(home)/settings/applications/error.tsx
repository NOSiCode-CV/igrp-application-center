"use client";

import { useEffect } from "react";

import { IGRPInlineError } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { StatusAwareError } from "@/components/errors/status-aware-error";

export default function ApplicationsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("applications.list");
  useEffect(() => {
    console.error("[applications] segment error", error);
  }, [error]);

  return (
    <StatusAwareError
      error={error}
      fallback={
        <IGRPInlineError
          title={t("loadErrorTitle")}
          message={t("loadErrorMessage")}
          onRetry={reset}
        />
      }
    />
  );
}
