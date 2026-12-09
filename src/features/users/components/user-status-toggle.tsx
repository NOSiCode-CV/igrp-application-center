"use client";

import { useState } from "react";

import {
  IGRPAlertDialog,
  IGRPButton,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type { IGRPUserDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { useUpdateUserStatus } from "@/features/users/use-users";
import { useServerErrorMessage } from "@/i18n/server-error";

interface UserStatusToggleProps {
  user: IGRPUserDTO;
}

export function UserStatusToggle({ user }: UserStatusToggleProps) {
  const { igrpToast } = useIGRPToast();
  const t = useTranslations("users.profile");
  const serverError = useServerErrorMessage();

  const { mutateAsync: updateStatus } = useUpdateUserStatus();
  const [open, setOpen] = useState(false);
  const isActive = user.status === "ACTIVE";
  const userLabel = user.name || user.email;

  const handleConfirm = async () => {
    const value = isActive ? "INACTIVE" : "ACTIVE";
    try {
      const res = await updateStatus({ id: user.id, value });
      if (!res.success) throw new Error(res.error);
      setOpen(false);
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
    }
  };

  return (
    <>
      <IGRPButton
        showIcon
        variant={isActive ? "destructive" : "default"}
        iconName={isActive ? "Ban" : "Check"}
        size="sm"
        onClick={() => setOpen(true)}
      >
        {isActive ? t("statusButton.deactivate") : t("statusButton.activate")}
      </IGRPButton>

      <IGRPAlertDialog
        open={open}
        onOpenChange={setOpen}
        title={
          isActive
            ? t("statusDialog.deactivateTitle")
            : t("statusDialog.activateTitle")
        }
        description={t.rich(
          isActive
            ? "statusDialog.deactivateDescription"
            : "statusDialog.activateDescription",
          {
            name: userLabel,
            strong: (chunks) => (
              <strong className="text-foreground">{chunks}</strong>
            ),
          },
        )}
        onAction={handleConfirm}
        actionLabel={
          isActive
            ? t("statusDialog.confirmDeactivate")
            : t("statusDialog.confirmActivate")
        }
        iconName={isActive ? "Lock" : "CircleCheck"}
        variant="primary"
      />
    </>
  );
}
