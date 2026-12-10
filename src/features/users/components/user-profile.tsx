"use client";

import {
  IGRPEmptyState,
  IGRPLoadingState,
} from "@igrp/igrp-framework-react-design-system";
import type { IGRPUserDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { useFiles } from "@/features/files/use-files";
import { useUserProfileActions } from "@/features/users/hooks/use-user-profile-actions";
import { useCurrentUser } from "@/features/users/use-users";

import { UserProfileHeader } from "./user-profile-header";
import { UserProfileTabs } from "./user-profile-tabs";

export function UserProfile() {
  const t = useTranslations("users.profile");
  const { data: user, isLoading, error } = useCurrentUser();
  if (error) throw error;
  if (isLoading) return <IGRPLoadingState label={t("loading")} showLabel />;
  if (!user)
    return <IGRPEmptyState kind="no-results" level={2} title={t("notFound")} />;
  return <UserProfileView user={user} />;
}

function UserProfileView({ user }: { user: IGRPUserDTO }) {
  const { data: avatarFile, isLoading: isLoadingAvatar } = useFiles(
    user.picture ?? "",
  );
  const { saveName, uploadAvatar, isUploadingAvatar } =
    useUserProfileActions(user);

  return (
    <div className="flex flex-col gap-6">
      <UserProfileHeader
        user={user}
        avatarUrl={avatarFile?.url ?? null}
        isResolvingAvatar={isLoadingAvatar}
        isUploadingAvatar={isUploadingAvatar}
        onUploadAvatar={uploadAvatar}
        onSaveName={saveName}
      />
      <UserProfileTabs user={user} />
    </div>
  );
}
