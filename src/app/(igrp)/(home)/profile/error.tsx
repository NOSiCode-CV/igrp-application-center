"use client";

import Link from "next/link";
import { useEffect } from "react";

import { IGRPInlineError } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { StatusAwareError } from "@/components/errors/status-aware-error";
import { usePageErrorDescription } from "@/i18n/server-error";

export default function ProfileError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("profile");
  const tc = useTranslations("common.actions");
  const description = usePageErrorDescription();
  useEffect(() => {
    console.error("[profile] segment error", error);
  }, [error]);

  return (
    <StatusAwareError
      error={error}
      fallback={
        <div className="flex flex-col items-start gap-3">
          <IGRPInlineError
            title={t("loadError")}
            message={description(error.digest)}
            onRetry={reset}
          />
          <Link href="/" className="text-link focus-visible:focus-ring">
            {tc("backHome")}
          </Link>
        </div>
      }
    />
  );
}
