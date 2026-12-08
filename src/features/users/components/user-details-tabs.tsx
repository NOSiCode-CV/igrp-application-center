"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import {
  IGRPButton,
  IGRPTabs,
  Skeleton,
} from "@igrp/igrp-framework-react-design-system";
import type { IGRPUserDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";
import { ErrorBoundary, type FallbackProps } from "react-error-boundary";

import { DepartmentListSimple } from "@/features/departments/components/dept-list-simple-container";
import { useServerErrorMessage } from "@/i18n/server-error";

import UserApplications from "./user-applications";
import { UserAuditLogTab } from "./user-audit-tab";
import { UserMetadataPanel } from "./user-metadata-panel";
import UserRoleList from "./user-role-list";
import { UserSessionsTab } from "./user-sessions-tab";
import UserSignature from "./user-signature";

function TabSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-4">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}

function TabError({ error, resetErrorBoundary }: FallbackProps) {
  const t = useTranslations("users.detail");
  const tc = useTranslations("common.actions");
  const serverError = useServerErrorMessage();
  const message =
    error instanceof Error ? serverError(error.message) : t("loadError");
  return (
    <div className="flex flex-col items-center gap-3 p-6 text-sm text-destructive">
      <p>{message}</p>
      <IGRPButton size="sm" onClick={resetErrorBoundary}>
        {tc("retry")}
      </IGRPButton>
    </div>
  );
}

function TabPanel({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary FallbackComponent={TabError}>
      <Suspense fallback={<TabSkeleton />}>{children}</Suspense>
    </ErrorBoundary>
  );
}

type TabValue =
  | "roles"
  | "departments"
  | "applications"
  | "signature"
  | "sessions"
  | "audit"
  | "metadata";

interface UserDetailsTabsProps {
  user: IGRPUserDTO;
}

const TAB_VALUES: TabValue[] = [
  "roles",
  "departments",
  "applications",
  "signature",
  "sessions",
  "audit",
  "metadata",
];

export function UserDetailsTabs({ user }: UserDetailsTabsProps) {
  const searchParams = useSearchParams();
  const t = useTranslations("users.detail.tabs");

  // Tab lives in the URL so the view is linkable. The links are `?tab=<value>`,
  // so following one drops any other query param (none is used on this page).
  const requested = searchParams.get("tab") as TabValue | null;
  const active: TabValue =
    requested && TAB_VALUES.includes(requested) ? requested : "roles";

  const panels: Record<TabValue, React.ReactNode> = {
    roles: <UserRoleList user={user} />,
    departments: <DepartmentListSimple user={user} />,
    applications: <UserApplications user={user} />,
    signature: <UserSignature user={user} />,
    sessions: user.id ? <UserSessionsTab username={user.id} /> : null,
    audit: <UserAuditLogTab userId={String(user.id)} />,
    metadata: <UserMetadataPanel userId={user.id} />,
  };

  // The DS mounts only the current item's content, which keeps panels lazy.
  return (
    // shortcut: DS IGRPTabs nav never clears its pending state (stale on Back); remove the key when the DS clears pending on value change. Known cost: the remount drops keyboard focus to <body> after a tab link is activated.
    <IGRPTabs
      key={active}
      as="nav"
      aria-label={t("label")}
      value={active}
      items={TAB_VALUES.map((value) => ({
        value,
        href: `?tab=${value}`,
        label: t(value),
        content: <TabPanel>{panels[value]}</TabPanel>,
      }))}
    />
  );
}
