import { IGRPLoadingState } from "@igrp/igrp-framework-react-design-system";
import { getTranslations } from "next-intl/server";

export default async function OAuthClientsLoading() {
  const t = await getTranslations("oauthClients.loading");
  return <IGRPLoadingState label={t("list")} showLabel />;
}
