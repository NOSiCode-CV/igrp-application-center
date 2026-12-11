import { getTranslations } from "next-intl/server";

import { ROUTES } from "@/lib/constants";

/** Header breadcrumb labels by route, in the user's language (next-ui labels in English by default). */
export async function getBreadcrumbRouteLabels(): Promise<
  Record<string, string>
> {
  const t = await getTranslations("breadcrumbs");
  return {
    "/settings": t("settings"),
    [ROUTES.APPLICATIONS]: t("applications"),
    [ROUTES.USERS]: t("users"),
    "/settings/departments": t("departments"),
    "/settings/accounts": t("accounts"),
    "/settings/accounts/clients": t("clients"),
    "/settings/accounts/services": t("services"),
    [ROUTES.OAUTH_CLIENT_NEW]: t("new"),
    [ROUTES.SERVICE_ACCOUNT_NEW]: t("new"),
    "/settings/audit": t("audit"),
    "/settings/customization": t("customization"),
    "/profile": t("profile"),
  };
}
