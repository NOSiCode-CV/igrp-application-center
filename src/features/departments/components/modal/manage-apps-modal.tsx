"use client";

import { useMemo } from "react";

import { igrpCompare } from "@igrp/framework-next/i18n";
import { useIGRPFormat } from "@igrp/framework-next/i18n/client";
import {
  type IGRPAssignmentChange,
  IGRPAssignmentList,
  IGRPFormDialog,
  IGRPInlineError,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { useApplications } from "@/features/applications/use-applications";
import { useServerErrorMessage } from "@/i18n/server-error";

import {
  useAddApplicationsToDepartment,
  useDepartmentAvailableApps,
  useRemoveApplicationsFromDepartment,
} from "../../use-departments";

interface ManageAppsModalProps {
  departmentCode: string;
  /** Names the dialog: «Aplicações de {dept}». */
  departmentName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const TYPE_KEYS: Record<string, "internal" | "external" | "system"> = {
  INTERNAL: "internal",
  EXTERNAL: "external",
  SYSTEM: "system",
};

export function ManageAppsModal({
  departmentCode,
  departmentName,
  open,
  onOpenChange,
}: ManageAppsModalProps) {
  const t = useTranslations("departments.manageApps");
  const tTypes = useTranslations("applications.details.types");
  const tRoot = useTranslations("departments");
  const serverError = useServerErrorMessage();
  const { formatLocale } = useIGRPFormat();
  const { igrpToast } = useIGRPToast();

  const available = useDepartmentAvailableApps(departmentCode || "");
  const assigned = useApplications({ departmentCode: departmentCode || "" });
  const addApplications = useAddApplicationsToDepartment();
  const removeApplications = useRemoveApplicationsFromDepartment();

  const isError = available.isError || assigned.isError;
  const loading = available.isLoading || assigned.isLoading;

  const items = useMemo(() => {
    const assignedCodes = new Set(assigned.data?.map((app) => app.code));
    const byCode = new Map<
      string,
      NonNullable<typeof available.data>[number]
    >();
    for (const app of available.data ?? []) byCode.set(app.code, app);
    for (const app of assigned.data ?? []) byCode.set(app.code, app);
    return Array.from(byCode.values())
      .sort((a, b) => igrpCompare(a.name, b.name, formatLocale))
      .map((app) => {
        const typeKey = TYPE_KEYS[app.type as string];
        return {
          id: app.code,
          name: app.name,
          description: typeKey ? tTypes(typeKey) : undefined,
          assigned: assignedCodes.has(app.code),
        };
      });
  }, [available.data, assigned.data, formatLocale, tTypes]);

  const run = async (
    mutate: typeof addApplications.mutateAsync,
    appCodes: string[],
  ) => {
    if (appCodes.length === 0) return;
    const result = await mutate({ code: departmentCode, appCodes });
    if (!result.success) throw new Error(result.error);
  };

  const onSave = async (
    changes: IGRPAssignmentChange[],
    // shortcut: the reason is not sent — the department add/remove API has no reason field; send it when the API takes one
    _reason: string,
  ) => {
    const codes = (on: boolean) =>
      changes.filter((c) => c.assigned === on).map((c) => c.id);
    try {
      await run(addApplications.mutateAsync, codes(true));
      await run(removeApplications.mutateAsync, codes(false));
    } catch (error) {
      igrpToast({
        id: "departments.apps-save",
        type: "error",
        title: t("toast.saveErrorTitle"),
        description:
          error instanceof Error
            ? serverError(error.message)
            : tRoot("unknownError"),
      });
      throw error;
    }
  };

  return (
    <IGRPFormDialog
      size="lg"
      open={open}
      onOpenChange={onOpenChange}
      title={t("title", { department: departmentName })}
      description={t("description")}
    >
      {isError ? (
        <IGRPInlineError
          title={t("loadError")}
          message={t("loadErrorHint")}
          retryLabel={t("retry")}
          onRetry={() => {
            if (available.isError) available.refetch();
            if (assigned.isError) assigned.refetch();
          }}
        />
      ) : (
        <IGRPAssignmentList
          mode="batch"
          label={t("label")}
          items={items}
          loading={loading}
          onSave={onSave}
        />
      )}
    </IGRPFormDialog>
  );
}
