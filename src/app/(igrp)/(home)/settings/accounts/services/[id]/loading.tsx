import { IGRPLoadingState } from "@igrp/igrp-framework-react-design-system";
import { getTranslations } from "next-intl/server";

export default async function ServiceAccountDetailLoading() {
  const t = await getTranslations("serviceAccounts.loading");
  return <IGRPLoadingState label={t("detail")} showLabel />;
}
