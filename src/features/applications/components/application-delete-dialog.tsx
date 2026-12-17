"use client";

import { useRouter } from "next/navigation";

import {
  IGRPAlertDialog,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { useDeleteApplication } from "@/features/applications/use-applications";
import { ROUTES } from "@/lib/constants";
import { isDefaultApiErrorMessage } from "@/lib/utilities";

/** Board M28: deleting an application asks for its name to be typed. */
export function ApplicationDeleteDialog({
  code,
  name,
  open,
  onOpenChange,
}: {
  code: string;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("applications.delete");
  const tc = useTranslations("common.actions");
  const router = useRouter();
  const { igrpToast } = useIGRPToast();
  const { mutateAsync: deleteApplication } = useDeleteApplication();

  async function confirmDelete() {
    const result = await deleteApplication(code);
    if (!result.success) {
      igrpToast({
        id: "applications.delete",
        type: "error",
        title: t("errorTitle"),
        // The server's reason (e.g. the application is in use) beats the generic line.
        description: isDefaultApiErrorMessage(result.error)
          ? t("errorDescription", { name })
          : result.error,
      });
      // The dialog stays open on a rejection.
      throw new Error(result.error);
    }
    igrpToast({
      id: "applications.delete",
      type: "success",
      title: t("successTitle"),
      description: t("success", { name }),
    });
    router.push(ROUTES.APPLICATIONS);
  }

  return (
    <IGRPAlertDialog
      variant="destructive"
      open={open}
      onOpenChange={onOpenChange}
      confirmText={name}
      onAction={confirmDelete}
      title={t("title", { name })}
      description={t("description")}
      cancelLabel={tc("cancel")}
      actionLabel={t("confirm")}
    />
  );
}
