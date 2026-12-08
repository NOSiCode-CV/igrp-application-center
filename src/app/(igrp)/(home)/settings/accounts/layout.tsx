import { igrpAuthorize } from "@igrp/framework-next";
import { IGRPPageHeader } from "@igrp/igrp-framework-react-design-system";
import { getTranslations } from "next-intl/server";

import { AccountsHeaderAction } from "@/features/accounts/components/accounts-header-action";
import { AccountsTabs } from "@/features/accounts/components/accounts-tabs";
import { CLIENT_CREATE_PERMISSION } from "@/lib/constants";
import { PAGE_HEADER_PROPS } from "@/lib/page-header";

export default async function AccountsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [t, canCreate] = await Promise.all([
    getTranslations("accounts.layout"),
    igrpAuthorize(CLIENT_CREATE_PERMISSION),
  ]);
  return (
    <div className="flex flex-col gap-6">
      <IGRPPageHeader
        {...PAGE_HEADER_PROPS}
        title={t("title")}
        description={t("description")}
        showBackButton
        urlBackButton="/settings"
      >
        <AccountsHeaderAction canCreate={canCreate} />
      </IGRPPageHeader>
      <AccountsTabs>{children}</AccountsTabs>
    </div>
  );
}
