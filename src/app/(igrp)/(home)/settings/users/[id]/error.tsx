"use client";

import Link from "next/link";
import { useEffect } from "react";

import { IGRPInlineError } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { StatusAwareError } from "@/components/errors/status-aware-error";
import { useErrorMessage } from "@/i18n/server-error";

export default function UserDetailsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const errorMessage = useErrorMessage();
  const t = useTranslations("users.error");
  useEffect(() => {
    console.error("[users/:id] segment error", error);
  }, [error]);

  return (
    <StatusAwareError
      error={error}
      fallback={
        <div className="flex flex-col items-center gap-4">
          <IGRPInlineError
            title={t("detailTitle")}
            message={errorMessage(error)}
            onRetry={reset}
          />
          <Link
            href="/settings/users"
            className="text-sm underline underline-offset-4 hover:text-link rounded-sm focus-visible:focus-ring"
          >
            {t("backToList")}
          </Link>
        </div>
      }
    />
  );
}
