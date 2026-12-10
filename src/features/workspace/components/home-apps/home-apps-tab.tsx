import { useTranslations } from "next-intl";

import { AppCatalog } from "./app-catalog";
import { RecentlyAccessed } from "./recently-accessed";
import { WelcomeBanner } from "./welcome-banner";

export function HomeAppsTab() {
  const t = useTranslations("workspace");
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold text-foreground">
          {t("home.title")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("home.subtitle")}</p>
      </header>
      <WelcomeBanner />
      <RecentlyAccessed />
      <AppCatalog />
    </div>
  );
}
