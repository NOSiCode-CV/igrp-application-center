import { IGRPLoadingState } from "@igrp/igrp-framework-react-design-system";
import { getTranslations } from "next-intl/server";

export default async function NewOAuthClientLoading() {
  const t = await getTranslations("oauthClients.loading");
  return <IGRPLoadingState label={t("new")} showLabel />;
}
