"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { IGRPButton, IGRPIcon } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { ROUTES } from "@/lib/constants";
import { PAGE_HEADER_ACTIONS_CLASS } from "@/lib/page-header";

/** The create action of the open tab; none on detail or new routes. */
export function AccountsHeaderAction({ canCreate }: { canCreate: boolean }) {
  const pathname = usePathname();
  const tc = useTranslations("oauthClients.toolbar");
  const ts = useTranslations("serviceAccounts.toolbar");
  if (!canCreate) return null;
  const isClients = pathname === ROUTES.OAUTH_CLIENTS;
  if (!isClients && pathname !== ROUTES.SERVICE_ACCOUNTS) return null;
  return (
    <div className={PAGE_HEADER_ACTIONS_CLASS}>
      <IGRPButton asChild>
        <Link
          href={
            isClients ? ROUTES.OAUTH_CLIENT_NEW : ROUTES.SERVICE_ACCOUNT_NEW
          }
        >
          <IGRPIcon iconName="Plus" aria-hidden="true" />
          {isClients ? tc("register") : ts("create")}
        </Link>
      </IGRPButton>
    </div>
  );
}
