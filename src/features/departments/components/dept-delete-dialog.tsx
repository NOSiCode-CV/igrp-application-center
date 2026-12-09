"use client";

import {
  IGRPAlertDialog,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type { DepartmentDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { useServerErrorMessage } from "@/i18n/server-error";

import { useDeleteDepartment } from "../use-departments";

interface DepartmentDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deptToDelete: DepartmentDTO;
  /** Subdepartments the API deletes together with this one. */
  descendants: number;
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
      description={
        <>
          <p>{t("delete.description")}</p>
          {descendants > 0 && (
            <p>{t("delete.cascade", { count: descendants })}</p>
          )}
        </>
      }
      title={t("delete.title")}
      cancelLabel={t("actions.cancel")}
      actionLabel={t("tree.delete")}
    />
  );
}
