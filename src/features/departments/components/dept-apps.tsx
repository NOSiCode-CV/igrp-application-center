"use client";

import {
  IGRPButton,
  IGRPEmptyState,
  IGRPInlineError,
  IGRPLoadingState,
  IGRPStatusBadge,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { useApplications } from "@/features/applications/use-applications";
import { useStatusLabel } from "@/i18n/status";
import { entityStatus } from "@/lib/utilities";

import { TYPE_KEYS } from "./modal/manage-apps-modal";

interface Props {
  departmentCode: string;
  onManage(): void;
}

/** The «Aplicações» tab: the department's applications, changed through M04. */
export function DepartmentApps({ departmentCode, onManage }: Props) {
  const t = useTranslations("departments.detail");
  const tm = useTranslations("departments.manageApps");
  const tTypes = useTranslations("applications.details.types");
  const statusLabel = useStatusLabel();
  const apps = useApplications({ departmentCode });

  const manage = (
    <IGRPButton showIcon iconName="AppWindow" onClick={onManage}>
      {t("manageApps")}
    </IGRPButton>
  );

  if (apps.isError) {
    return (
      <IGRPInlineError
        title={tm("loadError")}
        message={tm("loadErrorHint")}
        retryLabel={tm("retry")}
        onRetry={() => apps.refetch()}
      />
    );
  }
  if (apps.isLoading) {
    return <IGRPLoadingState label={t("apps.loading")} variant="list" />;
  }
  if (!apps.data?.length) {
    return (
      <IGRPEmptyState
        kind="first-time"
        title={t("apps.emptyTitle")}
        description={t("apps.emptyBody")}
        action={manage}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="leading-none font-semibold">{t("apps.title")}</div>
          <div className="text-muted-foreground text-sm">
            {t("apps.subtitle")}
          </div>
        </div>
        {manage}
      </div>
      <ul className="divide-y rounded-md border">
        {apps.data.map((app) => {
          const typeKey = TYPE_KEYS[app.type as string];
          return (
            <li
              key={app.code}
              className="flex items-center justify-between gap-3 px-3 py-2.5"
            >
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium">{app.name}</span>
                {typeKey && (
                  <span className="text-xs text-muted-foreground">
                    {tTypes(typeKey)}
                  </span>
                )}
              </span>
              <IGRPStatusBadge
                status={entityStatus(app.status)}
                label={statusLabel(app.status)}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
