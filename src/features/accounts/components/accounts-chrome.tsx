"use client";

import { usePathname } from "next/navigation";

import { ROUTES } from "@/lib/constants";

import { AccountsTabs } from "./accounts-tabs";

/**
 * The section header and tabs sit only on the two list routes: detail and new
 * pages bring their own h1 and way back (one of each per page).
 */
export function AccountsChrome({
  header,
  children,
}: {
  header: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  if (pathname !== ROUTES.OAUTH_CLIENTS && pathname !== ROUTES.SERVICE_ACCOUNTS)
    return children;
  return (
    <div className="flex flex-col gap-6">
      {header}
      <AccountsTabs>{children}</AccountsTabs>
    </div>
  );
}
