"use client";

import type { Route } from "next";
import Image from "next/image";
import Link from "next/link";

import {
  cn,
  IGRPButton,
  IGRPButtonLink,
  IGRPStatusBadge,
  Separator,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@igrp/igrp-framework-react-design-system";
import type { ApplicationDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { formatSlug, isSystemApp } from "@/features/applications/app-utils";
import { publicFileUrl } from "@/features/files/public-file-url";
import { getAppTileColor } from "@/features/workspace/lib/app-utils";
import { useStatusLabel } from "@/i18n/status";
import { config, ROUTES } from "@/lib/constants";
import { entityStatus } from "@/lib/utilities";

interface ApplicationCardProps {
  app: ApplicationDTO;
  onEdit?: (app: ApplicationDTO) => void;
}

const TYPE_KEYS = {
  INTERNAL: "internal",
  EXTERNAL: "external",
  SYSTEM: "system",
} as const;

const ACTION_BUTTON_HOVER =
  "hover:bg-primary-subtle hover:text-primary-subtle-foreground";

export function ApplicationCard({ app, onEdit }: ApplicationCardProps) {
  const t = useTranslations("applications.card");
  const tc = useTranslations("common.actions");
  const tType = useTranslations("applications.details.types");
  const statusLabel = useStatusLabel();
  const { name, code, status, description, slug, url } = app;
  const href = slug ? formatSlug(slug) : url;
  const isSystem = isSystemApp(app);
  const typeKey = TYPE_KEYS[app.type as keyof typeof TYPE_KEYS];
  const color = getAppTileColor(code ?? "");
  const initial = (name ?? code ?? "").charAt(0).toUpperCase();
  const appImage = app.picture;
  // No MinIO base configured: show the initial rather than a broken address.
  const imageSrc = !appImage
    ? null
    : /^https?:\/\//i.test(appImage)
      ? appImage
      : config.minioUrl
        ? publicFileUrl(appImage, config.minioUrl)
        : null;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 min-w-0">
      <div className="flex gap-3 min-w-0">
        <div
          className={cn(
            "relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg font-bold text-sm",
            color.bg,
            color.text,
          )}
        >
          {imageSrc ? (
            <Image
              src={imageSrc}
              alt=""
              fill
              className="object-cover"
              sizes="40px"
            />
          ) : (
            initial
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="min-w-0 text-sm font-semibold text-foreground">
            {/* Padding cancelled by a negative margin: a 44 px target, same card height. */}
            <Link
              href={`${ROUTES.APPLICATIONS}/${code}` as Route}
              title={name}
              className="-my-3 block truncate py-3 hover:underline focus-visible:focus-ring"
            >
              {name}
            </Link>
          </h2>
          <span title={code} className="truncate text-xs text-muted-foreground">
            {code}
          </span>
        </div>
      </div>

      <p
        className={cn(
          "text-xs text-muted-foreground line-clamp-2 leading-relaxed text-pretty",
          !description && "italic",
        )}
      >
        {description || t("noDescription")}
      </p>

      <Separator className="mt-auto" />
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <IGRPStatusBadge
            status={entityStatus(status)}
            label={statusLabel(status)}
            className="shrink-0"
          />
          {typeKey && (
            <span className="truncate text-xs text-muted-foreground">
              {tType(typeKey)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {!isSystem && onEdit && (
            <Tooltip>
              <TooltipTrigger asChild>
                <IGRPButton
                  size="icon"
                  variant="ghost"
                  showIcon
                  iconName="SquarePen"
                  onClick={() => onEdit(app)}
                  className={ACTION_BUTTON_HOVER}
                  aria-label={t("edit", { name })}
                />
              </TooltipTrigger>
              <TooltipContent>{tc("edit")}</TooltipContent>
            </Tooltip>
          )}

          {href && (
            <IGRPButtonLink
              href={href as Route}
              iconName="ExternalLink"
              label={t("open", { name })}
              size="icon"
              variant="ghost"
              showPendingIndicator={false}
              className={ACTION_BUTTON_HOVER}
            />
          )}
        </div>
      </div>
    </div>
  );
}
