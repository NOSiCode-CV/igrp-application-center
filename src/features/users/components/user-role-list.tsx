"use client";
import { useState } from "react";

import {
  type ColumnDef,
  IGRPAlertDialog,
  IGRPButton,
  IGRPDataTable,
  IGRPEmptyState,
  IGRPIcon,
  IGRPInlineError,
  IGRPLoadingState,
  IGRPRowActions,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type {
  IGRPUserDTO,
  RoleDTO,
} from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { useDepartments } from "@/features/departments/use-departments";
import { SUPER_ADMIN_ROLE_CODE } from "@/features/roles/role-constants";
import { useServerErrorMessage } from "@/i18n/server-error";

import { useAddUserRole, useRemoveUserRole, useUserRoles } from "../use-users";
import { UserAssignRolesDialog } from "./user-assign-roles-dialog";

export default function UserRoleList({ user }: { user: IGRPUserDTO }) {
  const { igrpToast } = useIGRPToast();
  const t = useTranslations("users");
  const serverError = useServerErrorMessage();
  const {
    data: userRoles,
    isLoading,
    isError,
    refetch,
  } = useUserRoles(user.id);
  const { data: departments } = useDepartments();
  const { mutateAsync: removeUserRole } = useRemoveUserRole();
  const { mutateAsync: addUserRole } = useAddUserRole();

  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  // `roleToRevoke` keeps its last value while `revokeOpen` is false, so the
  // title does not blank out during the close animation.
  const [roleToRevoke, setRoleToRevoke] = useState<RoleDTO | null>(null);
  const [revokeOpen, setRevokeOpen] = useState(false);

  const userLabel = user.name || user.email;
  const departmentName = (code: string) =>
    departments?.find((d) => d.code === code)?.name ?? code;

  // RoleDTO has no validity, so undo cannot restore an expiry date.
  const restoreRole = async (role: RoleDTO) => {
    try {
      const res = await addUserRole({
        id: user.id,
        departmentCode: role.departmentCode,
        request: { roles: [role.code] },
      });
      if (!res.success) {
        throw new Error(res.error);
      }
      igrpToast({
        id: `users.role-restore-${role.code}`,
        type: "success",
        title: t("roleList.toasts.restored"),
      });
    } catch (error) {
      igrpToast({
        id: `users.role-restore-${role.code}`,
        type: "error",
        title: t("roleList.toasts.restoreFailed"),
        description:
          error instanceof Error
            ? serverError(error.message)
            : t("unknownError"),
      });
    }
  };

  // Rethrows on failure so the dialog stays open with its error (R20).
  const handleRevokeRole = async (role: RoleDTO) => {
    try {
      const res = await removeUserRole({
        id: user.id,
        departmentCode: role.departmentCode,
        roleCodes: [role.code],
      });
      if (!res.success) throw new Error(res.error);
    } catch (err) {
      igrpToast({
        id: `users.role-revoke-${role.code}`,
        type: "error",
        title: t("roleList.toasts.removeFailed"),
        description: serverError((err as Error).message),
      });
      throw err;
    }
    igrpToast({
      id: `users.role-revoke-${role.code}`,
      type: "success",
      title: t("roleList.toasts.revoked"),
      description: t("roleList.toasts.revokedDescription", {
        role: role.name ?? role.code,
        user: userLabel,
        department: departmentName(role.departmentCode),
      }),
      duration: 10000,
      action: {
        label: t("roleList.toasts.undo"),
        onClick: () => {
          void restoreRole(role);
        },
      },
    });
    setRevokeOpen(false);
  };

  const columns: ColumnDef<RoleDTO>[] = [
    {
      id: "role",
      header: t("roleList.columns.role"),
      accessorFn: (r) => r.name ?? r.code,
    },
    {
      id: "department",
      header: t("roleList.columns.department"),
      accessorFn: (r) => departmentName(r.departmentCode),
    },
    {
      id: "actions",
      header: () => (
        <span className="sr-only">{t("roleList.columns.actions")}</span>
      ),
      enableHiding: false,
      cell: ({ row }) =>
        row.original.code === SUPER_ADMIN_ROLE_CODE ? (
          <span className="text-muted-foreground text-xs">
            {t("roleList.superadminLocked")}
          </span>
        ) : (
          <IGRPRowActions
            itemLabel={row.original.name ?? row.original.code}
            actions={[
              {
                id: "revoke",
                label: t("roleList.revokeRow", {
                  role: row.original.name ?? row.original.code,
                }),
                iconName: "ShieldOff",
                tone: "destructive",
                onSelect: () => {
                  setRoleToRevoke(row.original);
                  setRevokeOpen(true);
                },
              },
            ]}
          />
        ),
    },
  ];

  if (isLoading) {
    return <IGRPLoadingState label={t("roleList.loading")} showLabel />;
  }

  if (isError) {
    return (
      <IGRPInlineError
        message={t("roleList.loadError")}
        onRetry={() => refetch()}
      />
    );
  }

  const assignButton = (
    <IGRPButton size="sm" onClick={() => setAssignDialogOpen(true)}>
      <IGRPIcon iconName="Plus" />
      {t("roleList.assign")}
    </IGRPButton>
  );

  return (
    <div className="flex flex-col gap-4">
      {userRoles && userRoles.length > 0 ? (
        <>
          <div className="flex items-center justify-between gap-4">
            <p className="text-muted-foreground text-sm">
              {t("roleList.intro")}
            </p>
            {assignButton}
          </div>
          <IGRPDataTable<RoleDTO, unknown>
            showPagination
            mobile="cards"
            getRowLabel={(r) => r.name ?? r.code}
            rowTitle={(r) => r.name ?? r.code}
            columns={columns}
            data={userRoles}
            tableHeaderClassName="bg-muted"
          />
        </>
      ) : (
        <IGRPEmptyState
          kind="first-time"
          title={t("roleList.empty")}
          description={t("roleList.emptyDescription")}
          action={assignButton}
        />
      )}

      {assignDialogOpen && (
        <UserAssignRolesDialog
          open={assignDialogOpen}
          onOpenChange={setAssignDialogOpen}
          userId={user.id}
          userName={userLabel}
        />
      )}

      <IGRPAlertDialog
        open={revokeOpen}
        onOpenChange={setRevokeOpen}
        title={
          roleToRevoke
            ? t("roleList.revokeDialog.title", {
                role: roleToRevoke.name ?? roleToRevoke.code,
                user: userLabel,
                department: departmentName(roleToRevoke.departmentCode),
              })
            : ""
        }
        description={t("roleList.revokeDialog.description")}
        onAction={() =>
          roleToRevoke ? handleRevokeRole(roleToRevoke) : undefined
        }
        actionLabel={t("roleList.revoke")}
        iconName="ShieldOff"
        variant="destructive"
      />
    </div>
  );
}
