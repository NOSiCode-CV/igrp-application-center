// Server actions fall back to their own Portuguese strings when the API fails
// without a detail. Show those as the translated generic message; a real API
// detail already arrives translated through Accept-Language, so it passes through.

import { useCallback } from "react";

import { useTranslations } from "next-intl";

import { parsePublicDigest } from "@/lib/errors";
import { isDefaultApiErrorMessage } from "@/lib/utilities";

export function useServerErrorMessage(): (error?: string) => string {
  const t = useTranslations("common");
  return useCallback(
    (error) =>
      error && !isDefaultApiErrorMessage(error) ? error : t("serverError"),
    [t],
  );
}

/**
 * For errors rendered inside a page (query errors, error boundaries): only an
 * AppError's public message (digest) or a ProblemDetail `detail` is shown.
 * Any other error, in development too, becomes the translated generic text.
 */
export function useErrorMessage(): (error: unknown) => string {
  const serverError = useServerErrorMessage();
  return useCallback(
    (error) => {
      const e = error as
        | { digest?: string; problemDetail?: { detail?: unknown } }
        | undefined;
      const detail = e?.problemDetail?.detail;
      return serverError(
        parsePublicDigest(e?.digest).message ??
          (typeof detail === "string" ? detail : undefined),
      );
    },
    [serverError],
  );
}

/** Fixed description of a page error: asks for the reference only when there is one. */
export function usePageErrorDescription(): (digest?: string) => string {
  const t = useTranslations("common.pageError");
  return useCallback(
    (digest) =>
      digest ? t("withReference", { digest }) : t("withoutReference"),
    [t],
  );
}
