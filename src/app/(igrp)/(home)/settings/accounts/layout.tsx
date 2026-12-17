import { igrpAuthorize } from "@igrp/framework-next";
import { IGRPPageHeader } from "@igrp/igrp-framework-react-design-system";
import { getTranslations } from "next-intl/server";

import { AccountsChrome } from "@/features/accounts/components/accounts-chrome";
import { AccountsHeaderAction } from "@/features/accounts/components/accounts-header-action";
import { CLIENT_CREATE_PERMISSION } from "@/lib/constants";
import { PAGE_HEADER_PROPS } from "@/lib/page-header";

export default async function AccountsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [t, canCreate] = await Promise.all([
    getTranslations("accounts.layout"),
    igrpAuthorize(CLIENT_CREATE_PERMISSION),
  ]);
  // Same title on both tabs; the description names what the open tab lists.
  const header = (description: string) => (
    <IGRPPageHeader
      {...PAGE_HEADER_PROPS}
      title={t("title")}
      description={description}
      showBackButton
      urlBackButton="/settings"
    >
      <AccountsHeaderAction canCreate={canCreate} />
    </IGRPPageHeader>
  );
  return (
    <AccountsChrome
      header={header(t("description"))}
      servicesHeader={header(t("servicesDescription"))}
    >
      {children}
    </AccountsChrome>
  );
}
