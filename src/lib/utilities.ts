import { isIgrpAuthBypass } from "@igrp/framework-next-auth/providers";
import type { IGRPStatus } from "@igrp/igrp-framework-react-design-system";

// The predicate is defined once, in `@igrp/framework-next-auth/providers`, so
// the middleware, the framework and the session callbacks cannot disagree.

/**
 * Returns true when the UI should bypass the auth flow entirely — either
 * because preview mode is on, or because AUTH_PROVIDER=none.
 *
 * Call sites use this single predicate wherever they previously checked
 * `isPreviewMode()` alone, so `AUTH_PROVIDER=none` gets the same UX path as
 * preview mode: no redirect to /login, /login itself routes back to /,
 * mock session in the layout, /api/auth/* blocked at the middleware.
 */
export function isAuthBypass(): boolean {
  return isIgrpAuthBypass(process.env);
}

// Defined in next-auth so the middleware decision and the app's pages share it.
export { sanitizeCallbackUrl } from "@igrp/framework-next-auth/sanitize";

export function entityStatus(status: string | null | undefined): IGRPStatus {
  switch (status?.trim()) {
    case "ACTIVE":
      return "active";
    case "DELETED":
      return "deleted";
    case "TEMPORARY":
      return "pending";
    default:
      return "inactive";
  }
}

export function inviteStatus(status: string | null | undefined): IGRPStatus {
  if (!status) return "inactive";
  switch (status.trim()) {
    case "REJECTED":
    case "CANCELED":
      return "deleted";
    default:
      return "pending";
  }
}

export function getInitials(username: string) {
  const parts = username?.split(/[\s._-]+/).filter(Boolean);
  if (parts?.length === 0) return "";
  if (parts?.length === 1) return parts[0][0]?.toUpperCase() ?? "";
  return (parts[0][0] + parts[parts?.length - 1][0]).toUpperCase();
}

export function formatIconString(input: string): string {
  return input
    .replace(/([A-Z])/g, " $1")
    .replace(/([0-9]+)/g, " $1")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export const getMenuIcon = (type: string) => {
  switch (type) {
    case "FOLDER":
      return "Folder";
    case "EXTERNAL_PAGE":
      return "ExternalLink";
    case "MENU_PAGE":
      return "FileText";
    default:
      return "FileText";
  }
};

interface ApiErrorLike {
  details?: unknown;
  status?: number;
  message?: string;
  title?: string;
  /** RFC-7807 body parsed by the SDK (`ApiClientError.problemDetail`). */
  problemDetail?: {
    detail?: unknown;
    title?: unknown;
    errors?: unknown;
  };
}

export function extractApiError(error: unknown): string {
  const e = (error ?? {}) as ApiErrorLike;
  const detailsStr = typeof e.details === "string" ? e.details : null;
  if (detailsStr) {
    try {
      const parsed = JSON.parse(detailsStr) as {
        errors?: Record<string, string>;
        details?: string;
        title?: string;
      };

      if (parsed.errors) {
        const errorMessages = Object.values(parsed.errors).join(", ");
        return errorMessages;
      }

      if (parsed.details) {
        return parsed.details;
      }

      return parsed.title || getDefaultErrorMessage(e.status);
    } catch {
      return detailsStr;
    }
  }

  // The API translates `detail` into the request's Accept-Language (FR-21):
  // show it as-is when present.
  const detail = e.problemDetail?.detail;
  if (typeof detail === "string" && detail) {
    return detail;
  }

  if (typeof e.title === "string" && e.title) {
    return e.title;
  }

  if (e.status) {
    return getDefaultErrorMessage(e.status);
  }

  return e.message || "Erro desconhecido";
}

function getDefaultErrorMessage(status?: number): string {
  switch (status) {
    case 400:
      return "Requisição inválida";
    case 401:
      return "Não autorizado";
    case 403:
      return "Acesso negado";
    case 404:
      return "Recurso não encontrado";
    case 409:
      return "Conflito de dados";
    case 422:
      return "Dados inválidos";
    case 429:
      return "Muitas requisições, tente novamente mais tarde";
    case 500:
      return "Erro interno do servidor";
    case 502:
      return "Servidor indisponível";
    case 503:
      return "Serviço temporariamente indisponível";
    default:
      return "Erro na operação";
  }
}

/** Every generic fallback string `extractApiError` can produce. */
const DEFAULT_API_ERROR_MESSAGES = new Set([
  ...[400, 401, 403, 404, 409, 422, 429, 500, 502, 503, undefined].map(
    getDefaultErrorMessage,
  ),
  "Erro desconhecido",
]);

/**
 * Checks if preview mode is enabled from environment variable.
 * Handles whitespace, case sensitivity, and quotes.
 */
export function isPreviewMode(): boolean {
  const rawValue = process.env.IGRP_PREVIEW_MODE;
  const previewModeValue = rawValue
    ?.trim()
    ?.replace(/^["']|["']$/g, "")
    ?.toLowerCase();
  return previewModeValue === "true";
}

/**
 * Checks if authentication is disabled at the provider level (AUTH_PROVIDER=none).
 * Handles whitespace, case sensitivity, and quotes.
 */
export function isAuthDisabled(): boolean {
  const rawValue = process.env.AUTH_PROVIDER;
  const providerValue = rawValue
    ?.trim()
    ?.replace(/^["']|["']$/g, "")
    ?.toLowerCase();
  return providerValue === "none";
}

/**
 * Whether this app shows the Brand editor (spec §7.4). Off when the flag is
 * not exactly "true" and whenever auth is bypassed, since no save path can run
 * without a real session.
 */
export function isBrandingEnabled(): boolean {
  return process.env.IGRP_BRANDING_ENABLED === "true" && !isAuthBypass();
}

export const DATE_TIME_WITH_SECONDS: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
};

/**
 * True when `message` is one of the generic per-status fallbacks produced
 * by `extractApiError`, i.e. NOT a real message from the API. Used by the
 * status error page to avoid repeating the default copy twice.
 */
export function isDefaultApiErrorMessage(message: string): boolean {
  return DEFAULT_API_ERROR_MESSAGES.has(message);
}

/** Field -> message map from a 400 (`problemDetail.errors` or the old JSON `details.errors`). */
export function extractFieldErrors(
  error: unknown,
): Record<string, string> | undefined {
  const e = (error ?? {}) as ApiErrorLike;
  let errors: unknown = e.problemDetail?.errors;
  if (!errors && typeof e.details === "string") {
    try {
      errors = (JSON.parse(e.details) as { errors?: unknown }).errors;
    } catch {
      // not JSON: no field errors
    }
  }
  if (!errors || typeof errors !== "object") return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(errors)) {
    if (typeof v === "string") out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

/**
 * Builds the failure payload for `ActionResult`: the human message from
 * `extractApiError` plus the raw HTTP status when the SDK error carries one.
 * With field errors it also carries `fieldSummary` (the problem title): forms
 * that mark the fields show it instead of the joined `error`.
 */
export function toActionError(error: unknown): {
  error: string;
  status?: number;
  fieldErrors?: Record<string, string>;
  fieldSummary?: string;
} {
  const e = (error ?? {}) as ApiErrorLike;
  const fieldErrors = extractFieldErrors(error);
  const title = e.problemDetail?.title;
  return {
    error: extractApiError(error),
    status: typeof e.status === "number" ? e.status : undefined,
    ...(fieldErrors && { fieldErrors }),
    ...(fieldErrors &&
      typeof title === "string" &&
      title && { fieldSummary: title }),
  };
}
