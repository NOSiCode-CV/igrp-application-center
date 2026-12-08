"use client";

import { usePathname } from "next/navigation";

import { IGRPTabs } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { ROUTES } from "@/lib/constants";

const TABS = [
  { href: ROUTES.OAUTH_CLIENTS, labelKey: "oauthClients" },
  { href: ROUTES.SERVICE_ACCOUNTS, labelKey: "serviceAccounts" },
] as const;

/**
 * Each tab is a route: `IGRPTabs as="nav"` renders links (deep links,
 * middle-click, back button) and the layout's children sit below them.
 */
export function AccountsTabs({ children }: { children?: React.ReactNode }) {
  const t = useTranslations("accounts.tabs");
  const pathname = usePathname();
  const current =
    TABS.find(
      (tab) => pathname === tab.href || pathname.startsWith(`${tab.href}/`),
    )?.href ?? TABS[0].href;

  return (
    <div className="flex flex-col gap-6">
      {/* shortcut: DS IGRPTabs nav never clears its pending state (stale on Back); remove the key when the DS clears pending on value change. Known cost: the remount drops keyboard focus to <body> after a tab link is activated. */}
      <IGRPTabs
        key={current}
        as="nav"
        aria-label={t("label")}
        value={current}
        items={TABS.map((tab) => ({
          value: tab.href,
          href: tab.href,
          label: t(tab.labelKey),
          content: null,
        }))}
      />
      {children}
    </div>
  );
}
