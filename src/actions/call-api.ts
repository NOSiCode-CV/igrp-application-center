import "server-only";

import { getTranslations } from "next-intl/server";

import { isAuthBypass, toActionError } from "@/lib/utilities";

import { getClientAccess } from "./access-client";
import type { AccessClient, ActionResult } from "./types";

/**
 * The shape every SDK-backed action shares. The client is resolved OUTSIDE the
 * try: its `redirect("/login")` throws a control-flow error that Next must see,
 * and catching it would turn an expired session into an error toast.
 */
export async function callApi<T>(
  label: string,
  call: (client: AccessClient) => Promise<{ data: T }>,
  options?: { timeout?: number },
): Promise<ActionResult<T>> {
  // Preview has no Access Management session, only a stub token: refuse
  // quietly, as framework-next's actions do (AUTH_BYPASSED), instead of a 401
  // logged on every call and an "unauthorised" page.
  if (isAuthBypass()) {
    const t = await getTranslations("errors.actions");
    // No status: a 503 would read as "service under maintenance", which is untrue.
    return { success: false, error: t("previewUnavailable") };
  }
  const client = await getClientAccess(options);
  try {
    return { success: true, data: (await call(client)).data };
  } catch (error) {
    console.error(label, error);
    return { success: false, ...toActionError(error) };
  }
}
