import { IGRPLoadingState } from "@igrp/igrp-framework-react-design-system";
import { getTranslations } from "next-intl/server";

export default async function ApplicationDetailsLoading() {
  const t = await getTranslations("applications.details");
  return <IGRPLoadingState label={t("loading")} showLabel />;
}
