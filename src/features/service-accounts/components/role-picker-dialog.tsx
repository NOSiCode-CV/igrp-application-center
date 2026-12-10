"use client";

import { useState } from "react";

import { IGRPAssignmentDialog } from "@igrp/igrp-framework-react-design-system";
import type { RoleDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import {
  useDepartments,
  useRoles,
} from "@/features/departments/use-departments";
import { SUPER_ADMIN_ROLE_CODE } from "@/features/roles/role-constants";

/**
 * Roles of one department. Ones the account already has show as assigned and
 * locked (removing is the row action). The service-account API takes role ids
 * only, so there is no validity field.
 */
export function RolePickerDialog({
  open,
  onOpenChange,
  selectedIds,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedIds: readonly number[];
  onConfirm: (r: { scope: RoleDTO[]; selected: RoleDTO[] }) => Promise<void>;
}) {
  const t = useTranslations("serviceAccounts.rolePicker");
  const { data: departments } = useDepartments();
  const [pickedScope, setPickedScope] = useState<string>();
  const scope = pickedScope ?? departments?.[0]?.code ?? "";
  const roles = useRoles(scope);
  // The super admin role is never assignable here (R6).
  const items = (roles.data ?? []).filter(
    (r) => r.code !== SUPER_ADMIN_ROLE_CODE,
  );

  return (
    <IGRPAssignmentDialog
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
      getId={(r) => String(r.id)}
      getLabel={(r) => r.code}
      getDescription={(r) => r.description ?? undefined}
      selected={[]}
      assigned={selectedIds.map(String)}
      loading={roles.isLoading}
      loadError={
        roles.error
          ? { message: t("loadError"), onRetry: () => void roles.refetch() }
          : undefined
      }
      emptyText={t("empty")}
      confirmLabel={t("confirm")}
      onConfirm={(_scope, { ids }) => {
        const picked = new Set(ids);
        const assigned = new Set(selectedIds.map(String));
        return onConfirm({
          scope: items,
          // Assigned rows are locked: keep them, add the new picks.
          selected: items.filter((r) => {
            const id = String(r.id);
            return picked.has(id) || assigned.has(id);
          }),
        });
      }}
    />
  );
}
