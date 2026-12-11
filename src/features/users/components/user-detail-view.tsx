"use client";

import { useState } from "react";

import { IGRPPageBreadcrumbs } from "@igrp/framework-next-ui";
import {
  IGRPDetailPage,
  IGRPStatusBadge,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type { IGRPUserDTO } from "@igrp/platform-access-management-client-ts";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { userKeys } from "@/features/users/query-keys";
import {
  useCurrentUser,
  useUpdateUser,
  useUser,
} from "@/features/users/use-users";
import { ROUTES } from "@/lib/constants";
import { HttpStatusError } from "@/lib/errors";
import { entityStatus } from "@/lib/utilities";

import { userStatusLabel } from "../lib/i18n";
import { UserAvatarUploader } from "./user-avatar-uploader";
import { UserDetailsTabs } from "./user-details-tabs";
import { UserStatusToggle } from "./user-status-toggle";

export function UserDetailView({ id }: { id: string }) {
  const t = useTranslations("users.detail");
  const { data: user, isPending, isError, error, refetch } = useUser(id);
  const back = { href: ROUTES.USERS, label: t("back") };

  if (!user) {
    return (
      <IGRPDetailPage
        back={back}
        entity={{ title: t("fallbackTitle") }}
        status={
          isPending
            ? "loading"
            : isError &&
                !(error instanceof HttpStatusError && error.status === 404)
              ? "error"
              : "not-found"
        }
        loadingLabel={t("loading")}
        notFound={{
          title: t("notFoundTitle"),
          description: t("notFoundDescription"),
        }}
        error={{ message: t("loadError"), onRetry: () => refetch() }}
      />
    );
  }
  return <UserDetailReady user={user} back={back} />;
}

function UserDetailReady({
  user,
  back,
}: {
  user: IGRPUserDTO;
  back: { href: string; label: string };
}) {
  const t = useTranslations("users");
  const tStatus = useTranslations("common.status");
  const tCrumbs = useTranslations("breadcrumbs");
  const { igrpToast } = useIGRPToast();
  const queryClient = useQueryClient();
  const { mutateAsync: updateUser } = useUpdateUser();
  const { data: currentUser } = useCurrentUser();
  const [statusOpen, setStatusOpen] = useState(false);

  const isSelf = currentUser?.id === user.id;
  const isActive = user.status === "ACTIVE";
  const name = user.name || user.email || t("notAvailable");

  const saveName = async (value: string) => {
    const res = await updateUser({
      id: user.id,
      patch: { name: value.trim() },
    });
    if (!res.success) throw new Error(res.error);
    await queryClient.invalidateQueries({ queryKey: userKeys.detail(user.id) });
    await queryClient.invalidateQueries({ queryKey: userKeys.all });
    igrpToast({
      id: "users.name-update",
      type: "success",
      title: t("nameEditor.toasts.updated"),
      duration: 6000,
    });
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(user.email ?? "");
      igrpToast({
        id: "users.email-copy",
        type: "success",
        title: t("detail.emailCopied"),
        duration: 4000,
      });
    } catch {
      igrpToast({
        id: "users.email-copy",
        type: "error",
        title: t("detail.copyEmailFailed"),
      });
    }
  };

  return (
    <>
      <IGRPPageBreadcrumbs
        items={[
          { label: tCrumbs("settings"), href: "/settings" },
          { label: tCrumbs("users"), href: ROUTES.USERS },
          { label: name, href: `${ROUTES.USERS}/${user.id}` },
        ]}
      />
      <UserDetailsTabs
        user={user}
        back={back}
        entity={{
          title: name,
          editableTitle: {
            value: name,
            label: t("detail.nameLabel"),
            validate: (v) => (v.trim() ? undefined : t("detail.nameRequired")),
            onSave: saveName,
          },
          subtitle: user.email,
          avatar: <UserAvatarUploader user={user} />,
          status: (
            <IGRPStatusBadge
              status={entityStatus(user.status)}
              label={userStatusLabel(tStatus, user.status)}
            />
          ),
          secondaryActions: [
            {
              id: "copy-email",
              label: t("detail.copyEmail"),
              iconName: "Copy",
              onSelect: () => void copyEmail(),
              hidden: !user.email,
            },
            {
              id: "toggle-status",
              label: isActive ? t("columns.deactivate") : t("columns.activate"),
              iconName: isActive ? "Ban" : "Check",
              tone: isActive ? "destructive" : "default",
              onSelect: () => setStatusOpen(true),
              hidden: isSelf,
            },
          ],
        }}
      />
      <UserStatusToggle
        user={user}
        open={statusOpen}
        onOpenChange={setStatusOpen}
      />
    </>
  );
}
