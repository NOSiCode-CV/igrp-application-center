"use client";

import { useEffect } from "react";

import { IGRPInlineError } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { StatusAwareError } from "@/components/errors/status-aware-error";

export default function AuditError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("audit.error");
  useEffect(() => {
    console.error("[audit-segment] error:", error);
  }, [error]);

  return (
    <StatusAwareError
      error={error}
      fallback={
        <IGRPInlineError
          title={t("page")}
          message={t("message")}
          onRetry={reset}
        />
      }
    />
  );
}
