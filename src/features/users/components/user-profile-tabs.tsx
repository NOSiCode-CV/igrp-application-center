"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";

import {
  type IGRPTabItem,
  IGRPTabs,
} from "@igrp/igrp-framework-react-design-system";
import type { IGRPUserDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { TabLoading } from "./tab-loading";

const DepartmentListSimple = dynamic(
  () =>
    import("@/features/departments/components/dept-list-simple-container").then(
      (m) => m.DepartmentListSimple,
    ),
  { ssr: false, loading: () => <TabLoading /> },
);

const UserApplications = dynamic(() => import("./user-applications"), {
  ssr: false,
  loading: () => <TabLoading />,
});

const ProfileRoleList = dynamic(
  () => import("@/features/profile/components/profile-role-list"),
  { ssr: false, loading: () => <TabLoading /> },
);

const UserSignature = dynamic(() => import("./user-signature"), {
  ssr: false,
  loading: () => <TabLoading />,
});

export interface UserProfileTabsProps {
  user: IGRPUserDTO;
}

export function UserProfileTabs({ user }: UserProfileTabsProps) {
  const searchParams = useSearchParams();
  const t = useTranslations("users.profile.tabs");

  const tabs = useMemo<IGRPTabItem[]>(
    () => [
      {
        label: t("departments"),
        value: "departments",
        href: "?tab=departments",
        content: <DepartmentListSimple />,
      },
      {
        label: t("applications"),
        value: "applications",
        href: "?tab=applications",
        content: <UserApplications />,
      },
      {
        label: t("roles"),
        value: "roles",
        href: "?tab=roles",
        content: <ProfileRoleList />,
      },
      {
        label: t("signature"),
        value: "signature",
        href: "?tab=signature",
        content: <UserSignature user={user} />,
      },
    ],
    [user, t],
  );

  const requested = searchParams.get("tab");
  const value =
    requested && tabs.some((tab) => tab.value === requested)
      ? requested
      : tabs[0].value;

  return (
    <IGRPTabs
      as="nav"
      aria-label={t("label")}
      value={value}
      items={tabs}
      className="min-w-0"
      tabContentClassName="px-0"
    />
  );
}
