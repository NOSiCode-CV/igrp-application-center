import { Skeleton } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

export default function SettingsLoading() {
  const t = useTranslations("settings");
  return (
    <div className="flex flex-col gap-12" role="status" aria-busy="true">
      <span className="sr-only">{t("loading")}</span>
      <section>
        <Skeleton className="h-7 w-52" />
        <Skeleton className="h-4 w-64 mt-2 mb-6" />
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton loader
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      </section>
    </div>
  );
}
