"use client";

import {
  IGRPAlertDialog,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type { IGRPUserDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { useUpdateUserStatus } from "@/features/users/use-users";
import { useServerErrorMessage } from "@/i18n/server-error";

interface UserStatusToggleProps {
  user: IGRPUserDTO;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The M23 confirmation; the header ⋯ menu opens it. */
export function UserStatusToggle({
  user,
  open,
  onOpenChange,
}: UserStatusToggleProps) {
  const { igrpToast } = useIGRPToast();
  const t = useTranslations("users.profile");
  const serverError = useServerErrorMessage();

  const { mutateAsync: updateStatus, isPending } = useUpdateUserStatus();
  const isActive = user.status === "ACTIVE";
  const userLabel = user.name || user.email;
  const td = useTranslations(
    `users.statusDialog.${isActive ? "deactivate" : "activate"}`,
  );

  const handleConfirm = async () => {
    const value = isActive ? "INACTIVE" : "ACTIVE";
    try {
      const res = await updateStatus({ id: user.id, value });
      if (!res.success) throw new Error(res.error);
      onOpenChange(false);
      igrpToast({
        id: `users.status-${user.id}`,
        type: "success",
        title: isActive ? t("toasts.deactivated") : t("toasts.activated"),
        duration: 4000,
      });
    } catch (err) {
      igrpToast({
        id: `users.status-${user.id}`,
        type: "error",
        title: t("toasts.statusChangeFailed"),
        description: serverError((err as Error).message),
      });
      throw err; // keeps the dialog open (R20)
    }
  };

  return (
    <IGRPAlertDialog
      open={open}
      onOpenChange={onOpenChange}
      title={td("title", { name: userLabel })}
      description={td("description")}
      onAction={handleConfirm}
      actionLabel={isPending ? td("pending") : td("action")}
      iconName={isActive ? "Lock" : "CircleCheck"}
      variant={isActive ? "destructive" : "primary"}
    />
  );
}
