"use client";

import { useEffect } from "react";

import { IGRPInlineError } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { StatusAwareError } from "@/components/errors/status-aware-error";

export default function CustomizationError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("branding.errors");
  useEffect(() => {
    console.error("[customization-segment] error:", error);
  }, [error]);

  return (
    <StatusAwareError
      error={error}
      fallback={
        <IGRPInlineError
          title={t("load")}
          message={t("generic")}
          onRetry={reset}
        />
      }
    />
  );
}
