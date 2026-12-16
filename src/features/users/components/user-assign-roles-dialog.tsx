"use client";

import { useState } from "react";

import {
  IGRPAssignmentDialog,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import {
  useDepartments,
  useRoles,
} from "@/features/departments/use-departments";
import { SUPER_ADMIN_ROLE_CODE } from "@/features/roles/role-constants";
import { useServerErrorMessage } from "@/i18n/server-error";

import { useAddUserRole, useUserRoles } from "../use-users";

type UserAssignRolesDialogProps = {
  userId: string;
  userName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** M22: adds roles only; revoking is the row action of the roles table. */
export function UserAssignRolesDialog({
  userId,
  userName,
  open,
  onOpenChange,
}: UserAssignRolesDialogProps) {
  const t = useTranslations("users.assignRoles");
  const serverError = useServerErrorMessage();
  const { igrpToast } = useIGRPToast();
  const { data: departments } = useDepartments();
  const [pickedScope, setPickedScope] = useState<string>();
  // The first department until one is picked.
  const scope = pickedScope ?? departments?.[0]?.code ?? "";

  const roles = useRoles(scope);
  const { data: userRoles } = useUserRoles(userId);
  const { mutateAsync: addUserRole } = useAddUserRole();

  const assigned = (userRoles ?? [])
    .filter((r) => r.departmentCode === scope)
    .map((r) => r.code);

  return (
    <IGRPAssignmentDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("title", { user: userName })}
      description={t("description")}
      scopeLabel={t("scopeLabel")}
      scopes={(departments ?? []).map((d) => ({
        value: d.code,
        label: d.name,
      }))}
      scope={scope}
      onScopeChange={setPickedScope}
      items={(roles.data ?? []).filter((r) => r.code !== SUPER_ADMIN_ROLE_CODE)}
      getId={(r) => r.code}
      getLabel={(r) => r.name ?? r.code}
      getDescription={(r) => r.description ?? undefined}
      selected={[]}
      assigned={assigned}
      showValidity
      loading={roles.isLoading}
      loadError={
        roles.error
          ? { message: t("loadError"), onRetry: () => void roles.refetch() }
          : undefined
      }
      emptyText={t("empty")}
      confirmLabel={t("confirm")}
      onConfirm={async (departmentCode, { ids, validUntil }) => {
        const res = await addUserRole({
          id: userId,
          departmentCode,
          request: {
            roles: ids,
            ...(validUntil ? { expiresAt: validUntil } : {}),
          },
        });
        // A rejection keeps the dialog open with its inline error.
        if (!res.success) {
          const message = serverError(res.error);
          igrpToast({
            id: "users.roles-assign",
            type: "error",
            title: t("saveError"),
            description: message,
          });
          throw new Error(message);
        }
        igrpToast({
          id: "users.roles-assign",
          type: "success",
          title: t("toast", { count: ids.length }),
        });
      }}
    />
  );
}
