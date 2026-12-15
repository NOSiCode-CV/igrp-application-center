import { Skeleton } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

export default function OAuthClientDetailLoading() {
  const t = useTranslations("oauthClients.detail");
  return (
    <div className="flex flex-col gap-6" role="status" aria-busy="true">
      <span className="sr-only">{t("loading")}</span>
      <div className="flex items-center gap-4">
        <Skeleton className="size-13 rounded-xl" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-80" />
        </div>
      </div>
      <Skeleton className="h-96 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
    </div>
  );
}
