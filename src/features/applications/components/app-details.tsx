"use client";

import type { Route } from "next";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useIGRPFormat } from "@igrp/framework-next/i18n/client";
import { IGRPPageBreadcrumbs } from "@igrp/framework-next-ui";
import {
  cn,
  IGRPButtonLink,
  IGRPDetailPage,
  IGRPIcon,
  IGRPStatusBadge,
  Skeleton,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type { ApplicationDTO } from "@igrp/platform-access-management-client-ts";
import { useNow, useTranslations } from "next-intl";

import { formatSlug, isSystemApp } from "@/features/applications/app-utils";
import { ApplicationDeleteDialog } from "@/features/applications/components/application-delete-dialog";
import {
  useApplicationByCode,
  useMenus,
  useUpdateApplication,
} from "@/features/applications/use-applications";
import { isAllowedImageType } from "@/features/files/upload-rules";
import { useFiles, useUploadPublicFiles } from "@/features/files/use-files";
import { MenuList } from "@/features/menus/components/menu-list";
import { useRegisterCurrentUserApplicationAccess } from "@/features/users/use-users";
import { getAppTileColor } from "@/features/workspace/lib/app-utils";
import { useErrorMessage, useServerErrorMessage } from "@/i18n/server-error";
import { useStatusLabel } from "@/i18n/status";
import { ROUTES } from "@/lib/constants";
import { entityStatus } from "@/lib/utilities";

import { ApplicationFormDialog } from "./application-form-dialog";

const TYPE_KEYS = {
  INTERNAL: "internal",
  EXTERNAL: "external",
  SYSTEM: "system",
} as const;

function appAddress(app: ApplicationDTO): string | null {
  if (app.slug) return formatSlug(app.slug);
  return app.url || null;
}

export function ApplicationDetails({ code }: { code: string }) {
  const t = useTranslations("applications");
  const serverError = useServerErrorMessage();
  const errorMessage = useErrorMessage();
  const tc = useTranslations("common.actions");
  const format = useIGRPFormat();
  const now = useNow({ updateInterval: 60_000 });
  const statusLabel = useStatusLabel();
  const { igrpToast } = useIGRPToast();
  const back = { href: ROUTES.APPLICATIONS, label: t("details.back") };
  const { data: app, isLoading, error, refetch } = useApplicationByCode(code);
  const tCrumbs = useTranslations("breadcrumbs");
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // Same query the Menus tab uses: one request, no extra call for the count.
  const { data: menus } = useMenus(code);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const registeredFor = useRef<string | null>(null);

  const { mutate: registerAccess } = useRegisterCurrentUserApplicationAccess();

  const { mutateAsync: updateApplication } = useUpdateApplication();

  const uploadPicture = useUploadPublicFiles();
  const [uploadedFilePath, setUploadedFilePath] = useState<string | null>(null);

  const filePath = uploadedFilePath ?? app?.picture;
  const { data: fileUrl, isLoading: isLoadingFile } = useFiles(filePath ?? "", {
    enabled: Boolean(filePath),
  });

  useEffect(() => {
    if (code && registeredFor.current !== code) {
      registeredFor.current = code;
      registerAccess(code);
    }
  }, [code, registerAccess]);

  if (!app) {
    return (
      <IGRPDetailPage
        back={back}
        entity={{ title: t("details.fallbackTitle") }}
        status={isLoading ? "loading" : error ? "error" : "not-found"}
        loadingLabel={t("details.loading")}
        notFound={{ title: t("details.notFound") }}
        error={{
          title: t("details.loadErrorTitle"),
          message: errorMessage(error),
          onRetry: () => refetch(),
        }}
      />
    );
  }

  const isSystem = isSystemApp(app);
  const isBusy = uploadPicture.isPending || isLoadingFile;
  const tile = getAppTileColor(app.code ?? "");
  const address = appAddress(app);
  const typeKey = TYPE_KEYS[app.type as keyof typeof TYPE_KEYS];
  const updatedAt = app.lastModifiedDate ?? app.createdDate;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    if (!isAllowedImageType(file)) {
      igrpToast({
        id: "applications.image-upload",
        type: "error",
        title: t("details.uploadErrorTitle"),
        description: t("details.uploadInvalidType"),
      });
      return;
    }

    try {
      const path = await uploadPicture.mutateAsync({
        file,
        options: { folder: code },
      });

      const saved = await updateApplication({
        code: app.code,
        data: { picture: path },
      });
      if (!saved.success) {
        throw new Error(saved.error || t("details.uploadSaveError"));
      }

      setUploadedFilePath(path);
      igrpToast({
        id: "applications.image-upload",
        type: "success",
        title: t("details.uploadSuccessTitle"),
        duration: 6000,
      });
    } catch (err) {
      console.error("[applications/:code] picture upload failed", err);
      igrpToast({
        id: "applications.image-upload",
        type: "error",
        title: t("details.uploadErrorTitle"),
        description:
          err instanceof Error ? serverError(err.message) : String(err),
      });
    }
  };

  const facts = [
    address && {
      key: "address",
      label: t("details.facts.address"),
      value: address,
    },
    app.owner && {
      key: "owner",
      label: t("details.facts.owner"),
      value: app.owner,
    },
    updatedAt && {
      key: "updated",
      label: t("details.facts.updated"),
      value: (
        <time
          dateTime={updatedAt}
          title={format.formatDateTime(new Date(updatedAt), {
            dateStyle: "long",
            timeStyle: "short",
          })}
        >
          {format.formatRelativeTime(new Date(updatedAt), now)}
        </time>
      ),
    },
  ].filter(Boolean) as { key: string; label: string; value: React.ReactNode }[];

  const requested = searchParams.get("tab");
  const active = requested === "menus" ? "menus" : "details";

  return (
    <>
      <IGRPPageBreadcrumbs
        items={[
          { label: tCrumbs("settings"), href: "/settings" },
          { label: tCrumbs("applications"), href: ROUTES.APPLICATIONS },
          { label: app.name, href: `${ROUTES.APPLICATIONS}/${app.code}` },
        ]}
      />
      <IGRPDetailPage
        back={back}
        entity={{
          title: app.name,
          subtitle: typeKey ? t(`details.types.${typeKey}`) : undefined,
          status: (
            <IGRPStatusBadge
              status={entityStatus(app.status || "ACTIVE")}
              label={statusLabel(app.status || "ACTIVE")}
            />
          ),
          identifier: {
            label: t("details.code"),
            value: app.code,
            copyable: true,
          },
          actions: address ? (
            <IGRPButtonLink
              href={address as Route}
              target={app.url && !app.slug ? "_blank" : undefined}
              rel={app.url && !app.slug ? "noreferrer" : undefined}
              iconName="ExternalLink"
              label={t("details.openApp")}
              variant="secondary"
              size="sm"
            />
          ) : undefined,
          secondaryActions: [
            {
              id: "edit",
              label: tc("edit"),
              iconName: "Pencil",
              onSelect: () => setOpen(true),
              hidden: isSystem,
            },
            {
              id: "delete",
              label: tc("delete"),
              iconName: "Trash",
              tone: "destructive",
              onSelect: () => setDeleting(true),
              hidden: isSystem,
            },
          ],
        }}
        tabs={[
          {
            id: "details",
            href: "?tab=details",
            label: t("details.tabs.details"),
          },
          {
            id: "menus",
            href: "?tab=menus",
            label: t("details.tabs.menus"),
            badge: menus?.length,
          },
        ]}
        activeTab={active}
        status="ready"
      >
        {active === "menus" ? (
          <MenuList app={app} />
        ) : (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
              <div className="relative w-fit shrink-0" aria-busy={isBusy}>
                <button
                  type="button"
                  className="group relative block rounded-xl disabled:cursor-default focus-visible:focus-ring"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isSystem || uploadPicture.isPending}
                  aria-label={t("details.changeImage")}
                >
                  <span
                    className={cn(
                      "relative flex size-20 items-center justify-center overflow-hidden rounded-xl text-2xl font-bold",
                      tile.bg,
                      tile.text,
                    )}
                  >
                    {isLoadingFile && filePath ? (
                      <Skeleton className="size-full rounded-none" />
                    ) : fileUrl?.url ? (
                      <Image
                        src={fileUrl.url}
                        alt=""
                        fill
                        sizes="80px"
                        className="bg-background object-contain"
                      />
                    ) : (
                      (app.name ?? app.code ?? "").charAt(0).toUpperCase()
                    )}
                  </span>

                  {!isSystem && (
                    <span className="absolute -right-1.5 -bottom-1.5 flex size-7 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-sm transition-colors group-hover:border-primary group-hover:text-link">
                      <IGRPIcon
                        iconName={isBusy ? "LoaderCircle" : "Camera"}
                        className={cn("size-3.5", isBusy && "animate-spin")}
                      />
                    </span>
                  )}
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <span className="sr-only" aria-live="polite">
                  {uploadPicture.isPending
                    ? t("details.uploadingImage")
                    : isLoadingFile
                      ? t("details.loadingImage")
                      : ""}
                </span>
              </div>

              <p
                className={cn(
                  "max-w-prose text-sm text-pretty",
                  app.description
                    ? "text-foreground/80"
                    : "italic text-muted-foreground",
                )}
              >
                {app.description ||
                  (isSystem
                    ? t("card.noDescription")
                    : t("details.noDescription"))}
              </p>
            </div>

            {facts.length > 0 && (
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-10">
                {facts.map((fact) => (
                  <div key={fact.key} className="flex min-w-0 flex-col gap-0.5">
                    <dt className="text-xs text-muted-foreground">
                      {fact.label}
                    </dt>
                    <dd className="truncate text-sm font-medium">
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )}
      </IGRPDetailPage>
      {!isSystem && (
        <ApplicationDeleteDialog
          code={app.code}
          name={app.name}
          open={deleting}
          onOpenChange={setDeleting}
        />
      )}
      {!isSystem && (
        <ApplicationFormDialog
          open={open}
          onOpenChange={setOpen}
          application={app}
        />
      )}
    </>
  );
}
