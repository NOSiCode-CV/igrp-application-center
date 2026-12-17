"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import {
  IGRPButton,
  IGRPCopyTo,
  IGRPRowActions,
  IGRPStatusBadge,
  type IGRPTabItem,
  IGRPTabs,
} from "@igrp/igrp-framework-react-design-system";
import type { DepartmentDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { useApplications } from "@/features/applications/use-applications";
import { PermissionList } from "@/features/permissions/components/permission-list";
import { RolesListTree } from "@/features/roles/components/role-tree-list";
import { useStatusLabel } from "@/i18n/status";
import { entityStatus } from "@/lib/utilities";

import type { DeptTreeActions } from "../dept-tree-items";
import { useRoles } from "../use-departments";
import { DepartmentApps } from "./dept-apps";
import { MenuPermissions } from "./dept-menu";

interface Props {
  department: DepartmentDTO;
  /** Name of the parent department, when there is one. */
  parentName?: string;
  actions: DeptTreeActions;
  onManageApps(): void;
}

export function DepartmentDetail({
  department,
  parentName,
  actions,
  onManageApps,
}: Props) {
  const t = useTranslations("departments.detail");
  const tActions = useTranslations("departments.actions");
  const statusLabel = useStatusLabel();
  const searchParams = useSearchParams();
  // The same queries the tabs run, so the counts cost no extra request.
  const roles = useRoles(department.code);
  const apps = useApplications({ departmentCode: department.code });

  const tabs = useMemo<IGRPTabItem[]>(
    () => [
      {
        label: t("tabRoles"),
        badge: roles.data?.length,
        value: "roles",
        content: <RolesListTree departmentCode={department.code} />,
      },
      {
        label: t("tabPermissions"),
        value: "permissions",
        content: (
          <PermissionList
            departmentCode={department.code}
            departmentName={department.name}
          />
        ),
      },
      {
        label: t("tabApplications"),
        badge: apps.isPlaceholderData ? undefined : apps.data?.length,
        value: "applications",
        content: (
          <DepartmentApps
            departmentCode={department.code}
            onManage={onManageApps}
          />
        ),
      },
      {
        label: t("tabMenus"),
        value: "menus",
        content: (
          <MenuPermissions
            departmentCode={department.code}
            departmentName={department.name}
          />
        ),
      },
    ],
    [
      department.code,
      department.name,
      roles.data?.length,
      apps.data?.length,
      apps.isPlaceholderData,
      onManageApps,
      t,
    ],
  );

  const requestedTab = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(
    requestedTab && tabs.some((tab) => tab.value === requestedTab)
      ? requestedTab
      : tabs[0].value,
  );

  // Local state plus a URL update the client router ignores: no server round trip.
  const handleTabChange = (next: string) => {
    setActiveTab(next);
    const params = new URLSearchParams(window.location.search);
    params.set("tab", next);
    window.history.replaceState(null, "", `?${params.toString()}`);
  };

  return (
    <div className="w-full">
      <div className="flex flex-col lg:flex-row items-start justify-between mb-6 gap-4">
        <div className="w-full min-w-0 lg:w-auto">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-xl font-bold text-balance">
              {department.name}
            </h2>
            {/* The board shows an active department; only a different state is worth a badge. */}
            {department.status && department.status !== "ACTIVE" && (
              <IGRPStatusBadge
                status={entityStatus(department.status)}
                label={statusLabel(department.status)}
              />
            )}
          </div>
          <p className="flex flex-wrap items-center gap-x-1.5 text-muted-foreground text-sm">
            <span>{t("code")}</span>
            <span
              translate="no"
              className="font-mono text-xs bg-muted px-2 py-0.5 rounded"
            >
              {department.code}
            </span>
            <IGRPCopyTo value={department.code} />
            {parentName && (
              <>
                <span aria-hidden>·</span>
                <span>{t("inParent", { parent: parentName })}</span>
              </>
            )}
            <span aria-hidden>·</span>
            <span>{department.description || t("noDescription")}</span>
          </p>
        </div>

        <div className="flex w-full items-center gap-2 lg:w-auto">
          <IGRPButton
            showIcon
            iconName="FolderPlus"
            variant="outline"
            className="flex-1 sm:flex-none"
            onClick={() => actions.onCreateSub(department)}
          >
            {t("newSub")}
          </IGRPButton>
          {/* Outlined like «Novo subdepartamento» beside it (board T10). */}
          <IGRPRowActions
            triggerVariant="outline"
            itemLabel={department.name || department.code}
            actions={[
              {
                id: "edit",
                label: tActions("edit"),
                iconName: "Pencil",
                onSelect: () => actions.onEdit(department),
              },
              {
                id: "manageApps",
                label: t("manageApps"),
                iconName: "AppWindow",
                onSelect: onManageApps,
              },
              {
                id: "delete",
                label: t("delete"),
                iconName: "Trash",
                tone: "destructive",
                onSelect: () => actions.onDelete(department),
              },
            ]}
          />
        </div>
      </div>

      <IGRPTabs
        value={activeTab}
        onValueChange={handleTabChange}
        items={tabs}
        className="min-w-0"
        tabContentClassName="px-0"
      />
    </div>
  );
}
