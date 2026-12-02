import { IGRPLoadingState } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

export function TabLoading() {
  const t = useTranslations("users.detail");
  return <IGRPLoadingState label={t("loading")} showLabel />;
}
