"use client";

import { useState } from "react";

import { IGRPScopedPickerDialog } from "@igrp/igrp-framework-react-design-system";
import type { PermissionDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import {
  useDepartmentPermissions,
  useDepartments,
} from "@/features/departments/use-departments";

export function PermissionPickerDialog({
  open,
  onOpenChange,
  selectedIds,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedIds: readonly number[];
  onConfirm: (r: {
    scope: PermissionDTO[];
    selected: PermissionDTO[];
  }) => Promise<void>;
}) {
  const t = useTranslations("serviceAccounts.permissionPicker");
  const { data: departments } = useDepartments();
  const [pickedScope, setPickedScope] = useState<string>();
  const scope = pickedScope ?? departments?.[0]?.code ?? "";
  const permissions = useDepartmentPermissions(scope);
  const items = permissions.data ?? [];

  return (
    <IGRPScopedPickerDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("title")}
      description={t("description")}
      scopeLabel={t("scopeLabel")}
      scopes={(departments ?? []).map((d) => ({
        value: d.code,
        label: d.name,
      }))}
      scope={scope}
      onScopeChange={setPickedScope}
      items={items}
      getId={(p) => String(p.id)}
      getLabel={(p) => p.name}
      getDescription={(p) => p.description ?? undefined}
      selected={selectedIds.map(String)}
      loading={permissions.isLoading}
      loadError={
        permissions.error
          ? {
              message: t("loadError"),
              onRetry: () => void permissions.refetch(),
            }
          : undefined
      }
      emptyText={t("empty")}
      confirmLabel={t("confirm")}
      onConfirm={(_scope, ids) => {
        const picked = new Set(ids);
        return onConfirm({
          scope: items,
          selected: items.filter((p) => picked.has(String(p.id))),
        });
      }}
    />
  );
}
