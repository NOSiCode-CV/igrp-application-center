import "server-only";

import { igrpAuthorize } from "@igrp/framework-next";
import { getTranslations } from "next-intl/server";

/* The page guard is navigation; this check is the enforcement in front of the
   SDK call (docs/PERMISSIONS.md). The AM API enforces the same code again. */
export async function clientPermissionDenied(permission: string) {
  if (await igrpAuthorize(permission)) return null;
  const t = await getTranslations("errors.actions");
  return { success: false as const, status: 403, error: t("clientForbidden") };
}
