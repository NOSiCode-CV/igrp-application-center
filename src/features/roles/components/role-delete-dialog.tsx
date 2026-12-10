"use client";

import {
  IGRPAlertDialog,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { useDeleteRole } from "@/features/departments/use-departments";
import { useServerErrorMessage } from "@/i18n/server-error";

interface RoleDeleteDialogProps {
  departmentCode: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roleToDelete: string;
  roleName: string;
}

export function RoleDeleteDialog({
  departmentCode,
  open,
  onOpenChange,
  roleToDelete,
  roleName,
}: RoleDeleteDialogProps) {
  const t = useTranslations("roles.delete");
  const serverError = useServerErrorMessage();
  const { igrpToast } = useIGRPToast();
  const { mutateAsync: deleteRole } = useDeleteRole();

  async function confirmDelete() {
    try {
      const result = await deleteRole({
        departmentCode,
        roleCode: roleToDelete,
      });
      if (!result.success) {
        throw new Error(result.error);
      }
      igrpToast({
        id: "roles.delete",
        type: "success",
        title: t("toast.successTitle"),
        description: t("toast.successDescription", { name: roleName }),
        duration: 4000,
      });
      onOpenChange(false);
    } catch (error) {
      igrpToast({
        id: "roles.delete",
        type: "error",
        title: t("toast.errorTitle"),
        description: serverError((error as Error).message),
      });
      // Rethrow so the dialog stays open with the typed code (M09#5).
      throw error;
    }
  }

  return (
    <IGRPAlertDialog
      variant="destructive"
      open={open}
      onOpenChange={onOpenChange}
      confirmText={roleToDelete}
      onAction={confirmDelete}
      title={t("title", { name: roleName })}
      description={t("description")}
      cancelLabel={t("cancel")}
      actionLabel={t("confirm")}
    />
  );
}
