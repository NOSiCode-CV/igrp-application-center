"use client";

import { useEffect } from "react";

import { IGRPInlineError } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { StatusAwareError } from "@/components/errors/status-aware-error";

export default function UsersError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("users.error");
  useEffect(() => {
    console.error("[users-segment] error:", error);
  }, [error]);

  /* `InlineError`, like every other settings segment: this route had its own
     hand-rolled fallback with its own icon, its own heading level and the raw
     `error.message` shown to an administrator. One vocabulary — and the message
     an API returns is not copy anyone wrote for this screen. */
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
