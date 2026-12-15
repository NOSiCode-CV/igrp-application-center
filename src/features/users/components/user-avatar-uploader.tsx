"use client";

import { useRef, useState } from "react";

import {
  cn,
  IGRPIcon,
  IGRPUserAvatar,
  Skeleton,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type { IGRPUserDTO } from "@igrp/platform-access-management-client-ts";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { useFiles, useUploadPublicFiles } from "@/features/files/use-files";
import { useUpdateUser } from "@/features/users/use-users";
import { useServerErrorMessage } from "@/i18n/server-error";
import { getInitials } from "@/lib/utilities";

interface UserAvatarUploaderProps {
  user: IGRPUserDTO;
}

export function UserAvatarUploader({ user }: UserAvatarUploaderProps) {
  const { data: avatarUrl, isLoading: isLoadingFile } = useFiles(
    user?.picture || "",
  );
  const { mutateAsync: updateUser } = useUpdateUser();
  const uploadFile = useUploadPublicFiles();
  const queryClient = useQueryClient();
  const { igrpToast } = useIGRPToast();
  const t = useTranslations("users.avatar");
  const serverError = useServerErrorMessage();

  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setUploading] = useState(false);

  const currentAvatarUrl = avatarUrl?.url || null;

  const handlePick = () => inputRef.current?.click();

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const uploadedPath = await uploadFile.mutateAsync({
        file,
        options: { folder: `users/${user.id}/avatar` },
      });
      if (!uploadedPath) throw new Error(t("uploadNoPath"));
      const res = await updateUser({
        id: user.id,
        patch: { picture: uploadedPath },
      });
      if (!res.success) throw new Error(res.error);
      await queryClient.invalidateQueries({ queryKey: ["user", user.id] });
      igrpToast({
        id: "users.avatar-upload",
        type: "success",
        title: t("updated"),
        duration: 4000,
      });
    } catch (err) {
      igrpToast({
        id: "users.avatar-upload",
        type: "error",
        title: t("updateFailed"),
        description: serverError((err as Error).message),
      });
    } finally {
      setUploading(false);
    }
  };

  const busy = isLoadingFile || isUploading;

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFile}
      />
      <button
        type="button"
        className="relative group cursor-pointer rounded-full p-0 border-0 bg-transparent focus-visible:focus-ring"
        onClick={handlePick}
        aria-label={t("change", { name: user.name || user.email || "" })}
      >
        <div className="absolute -inset-1 rounded-full blur opacity-75 group-hover:opacity-100 transition" />
        <IGRPUserAvatar
          alt={user?.name}
          image={currentAvatarUrl}
          fallbackContent={
            busy ? (
              <Skeleton className="size-full" />
            ) : (
              getInitials(user?.name || user?.email || "")
            )
          }
          className="relative size-12 bg-background shadow-sm transition-transform duration-300 group-hover:scale-105"
          fallbackClass="text-sm"
        />
        <div className="absolute -bottom-1 -right-1 bg-background rounded-full p-1 shadow-md border border-border group-hover:border-primary transition-colors">
          <IGRPIcon
            iconName={busy ? "LoaderCircle" : "Camera"}
            className={cn(
              "size-3 text-muted-foreground group-hover:text-link transition-colors",
              busy && "animate-spin",
            )}
          />
        </div>
      </button>
    </>
  );
}
