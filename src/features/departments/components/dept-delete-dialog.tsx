"use client";

import {
  IGRPAlertDialog,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type { DepartmentDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { useServerErrorMessage } from "@/i18n/server-error";

import { useDeleteDepartment, useRolesOf } from "../use-departments";

interface DepartmentDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deptToDelete: DepartmentDTO;
  /** Subdepartments the API deletes together with this one. */
  descendants: DepartmentDTO[];
}

export function DepartmentDeleteDialog({
  open,
  onOpenChange,
  deptToDelete,
  descendants,
}: DepartmentDeleteDialogProps) {
  const t = useTranslations("departments");
  const serverError = useServerErrorMessage();
  const { igrpToast } = useIGRPToast();
  const { mutateAsync: deleteDepartment } = useDeleteDepartment();
  // The roles go with every subdepartment too (board M03 «Também são eliminados»).
  const roleQueries = useRolesOf(
    [deptToDelete.code, ...descendants.map((d) => d.code)],
    open,
  );
  const roleCount = roleQueries.reduce((n, q) => n + (q.data?.length ?? 0), 0);

  async function confirmDelete() {
    try {
      const result = await deleteDepartment(deptToDelete.code);

      if (!result.success) {
        throw new Error(result.error);
      }

      igrpToast({
        id: "departments.delete",
        type: "success",
        title: t("delete.toast.successTitle"),
        description: t("delete.toast.successDescription", {
          name: deptToDelete.name,
        }),
        duration: 4000,
      });

      onOpenChange(false);
    } catch (error) {
      igrpToast({
        id: "departments.delete",
        type: "error",
        title: t("delete.toast.errorTitle"),
        description: serverError((error as Error).message),
      });
      throw error;
    }
  }

  return (
    <IGRPAlertDialog
      variant="destructive"
      open={open}
      onOpenChange={onOpenChange}
      confirmText={deptToDelete.code}
      onAction={confirmDelete}
      description={t("delete.description")}
      title={t("delete.title", {
        name: deptToDelete.name || deptToDelete.code,
      })}
      cancelLabel={t("actions.cancel")}
      actionLabel={t("delete.action")}
    >
      {(descendants.length > 0 || roleCount > 0) && (
        <div className="text-sm">
          <p>{t("delete.alsoDeleted")}</p>
          <ul className="mt-1 list-disc pl-5 text-muted-foreground">
            {descendants.length > 0 && (
              <li>
                {t("delete.subdepartments", {
                  count: descendants.length,
                  names: descendants.map((d) => d.name || d.code).join(", "),
                })}
              </li>
            )}
            {roleCount > 0 && (
              <li>{t("delete.roles", { count: roleCount })}</li>
            )}
          </ul>
        </div>
      )}
    </IGRPAlertDialog>
  );
}
