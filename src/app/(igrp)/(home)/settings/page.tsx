import type { Metadata } from "next";

import { igrpAuthorize } from "@igrp/framework-next";
import { IGRPPageHeader } from "@igrp/igrp-framework-react-design-system";
import { getTranslations } from "next-intl/server";

import {
  SettingsCard,
  type SettingsItem,
} from "@/features/settings/components/settings-card";
import {
  APPLICATIONS_LIST_PERMISSION,
  AUDIT_VIEW_PERMISSION,
  CLIENT_LIST_PERMISSION,
  CUSTOMIZE_PERMISSION,
  DEPARTMENTS_LIST_PERMISSION,
  USERS_LIST_PERMISSION,
} from "@/lib/constants";
import { PAGE_HEADER_PROPS } from "@/lib/page-header";
import { isBrandingEnabled } from "@/lib/utilities";

/** `settings.items.*` key of each card. */
type SettingsItemKey =
  | "applications"
  | "users"
  | "departments"
  | "oauthClients"
  | "audit"
  | "customization";

/* Titles match the heading of the page each card opens, so the label promises
   exactly what the destination delivers. Descriptions name the actions that
   are actually available there — nothing the screen cannot do. Both live in
   the messages under `settings.items.<key>`. */
const settingsConfig: {
  general: (Omit<SettingsItem, "title" | "description"> & {
    key: SettingsItemKey;
    /** The card is hidden without it — same permission its page asserts. */
    permission?: string;
  })[];
} = {
  general: [
    {
      id: "gestao-de-aplicacoes",
      key: "applications",
      icon: "AppWindow",
      href: "/settings/applications",
      permission: APPLICATIONS_LIST_PERMISSION,
      accent: "primary",
    },
    {
      id: "gestao-de-utilizadores",
      key: "users",
      icon: "Users",
      href: "/settings/users",
      permission: USERS_LIST_PERMISSION,
      accent: "info",
    },
    {
      id: "gestao-de-departamentos",
      key: "departments",
      icon: "ShieldCheck",
      href: "/settings/departments",
      permission: DEPARTMENTS_LIST_PERMISSION,
      accent: "success",
    },
    {
      id: "gestao-contas-servicos",
      key: "oauthClients",
      icon: "KeyRound",
      href: "/settings/accounts",
      permission: CLIENT_LIST_PERMISSION,
      accent: "primary",
    },
    {
      id: "auditoria-relatorios",
      key: "audit",
      icon: "FileChartColumn",
      href: "/settings/audit",
      accent: "info",
    },
    /* Hidden unless branding is on and the user may customize. */
    {
      id: "customizacao",
      key: "customization",
      icon: "Palette",
      href: "/settings/customization",
      accent: "warning",
    },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings.meta");
  return { title: t("title"), description: t("description") };
}

export default async function SettingsPage() {
  const brandingEnabled = isBrandingEnabled();
  const [canViewAudit, canCustomize, t, allowed] = await Promise.all([
    igrpAuthorize(AUDIT_VIEW_PERMISSION),
    brandingEnabled && igrpAuthorize(CUSTOMIZE_PERMISSION),
    getTranslations("settings"),
    Promise.all(
      settingsConfig.general.map(
        (item) => !item.permission || igrpAuthorize(item.permission),
      ),
    ),
  ]);
  const items: SettingsItem[] = settingsConfig.general
    .filter((_, index) => allowed[index])
    .filter((item) => item.id !== "auditoria-relatorios" || canViewAudit)
    .filter((item) => item.key !== "customization" || canCustomize)
    .map(({ key, permission: _permission, ...item }) => ({
      ...item,
      title: t(`items.${key}.title`),
      description: t(`items.${key}.description`),
    }));

  return (
    <div className="flex flex-col gap-6">
      <IGRPPageHeader
        {...PAGE_HEADER_PROPS}
        title={t("title")}
        description={t("subtitle")}
      />
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <SettingsCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}
