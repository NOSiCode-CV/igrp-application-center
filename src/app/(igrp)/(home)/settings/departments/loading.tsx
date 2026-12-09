import { IGRPLoadingState } from "@igrp/igrp-framework-react-design-system";
import { getTranslations } from "next-intl/server";

export default async function DepartmentsLoading() {
  const t = await getTranslations("departments.sidebar");
  return <IGRPLoadingState label={t("loading")} variant="tree" showLabel />;
}
