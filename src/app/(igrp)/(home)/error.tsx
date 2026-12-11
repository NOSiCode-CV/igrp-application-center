"use client";

import { useEffect } from "react";

import { IGRPInlineError } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { StatusAwareError } from "@/components/errors/status-aware-error";
import { usePageErrorDescription } from "@/i18n/server-error";

export default function HomeError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("workspace");
  const description = usePageErrorDescription();
  useEffect(() => {
    console.error("[home] segment error", error);
  }, [error]);

  return (
    <StatusAwareError
      error={error}
      fallback={
        <IGRPInlineError
          title={t("loadError")}
          message={description(error.digest)}
          onRetry={reset}
        />
      }
    />
  );
}
