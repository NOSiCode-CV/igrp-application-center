"use client";

import { useEffect, useMemo, useState } from "react";

import { igrpCompare } from "@igrp/framework-next/i18n";
import { useIGRPFormat } from "@igrp/framework-next/i18n/client";
import {
  type IGRPAssignmentChange,
  IGRPAssignmentList,
  IGRPEmptyState,
  IGRPFormDialog,
  IGRPInlineError,
  IGRPLabel,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { useApplications } from "@/features/applications/use-applications";
import { useServerErrorMessage } from "@/i18n/server-error";

import {
  useAddMenusToDepartment,
  useDepartmentAvailableMenus,
  useDepartmentMenus,
  useRemoveMenusFromDepartment,
} from "../../use-departments";

interface ManageMenusModalProps {
  departmentCode: string;
  /** Names the dialog: «Aplicações de {dept}». */
  departmentName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ManageMenusModal({
  departmentCode,
  departmentName,
  open,
  onOpenChange,
}: ManageMenusModalProps) {
  const t = useTranslations("departments.manageMenus");
  const tRoot = useTranslations("departments");
  const serverError = useServerErrorMessage();
  const { formatLocale } = useIGRPFormat();
  const { igrpToast } = useIGRPToast();

  const [selectedApp, setSelectedApp] = useState("");

  const available = useDepartmentAvailableMenus(selectedApp, departmentCode);
  const assigned = useDepartmentMenus(selectedApp, departmentCode);
  const addMenus = useAddMenusToDepartment();
  const removeMenus = useRemoveMenusFromDepartment();
  const apps = useApplications({ departmentCode: departmentCode || "" });

  const isError = available.isError || assigned.isError;
  // Settled with no application: nothing to choose, so no list to wait for.
  const noApps = !apps.isLoading && !apps.isError && !apps.data?.length;
  const loading = available.isLoading || assigned.isLoading;

  // Start from a clean choice each time the dialog opens.
  useEffect(() => {
    if (open) setSelectedApp("");
  }, [open]);

  const sortedApps = useMemo(
    () =>
      [...(apps.data ?? [])].sort((a, b) =>
        igrpCompare(a.name, b.name, formatLocale),
      ),
    [apps.data, formatLocale],
  );

  // Default to the first application of the department.
  useEffect(() => {
    if (open && !selectedApp && sortedApps.length > 0) {
      setSelectedApp(sortedApps[0].code);
    }
  }, [open, selectedApp, sortedApps]);

  const items = useMemo(() => {
    const assignedCodes = new Set(assigned.data?.map((m) => m.code));
    const byCode = new Map<
      string,
      NonNullable<typeof available.data>[number]
    >();
    for (const m of available.data ?? []) byCode.set(m.code, m);
    for (const m of assigned.data ?? []) byCode.set(m.code, m);
    return Array.from(byCode.values())
      .filter((m) => m.applicationCode === selectedApp)
      .sort((a, b) => igrpCompare(a.name, b.name, formatLocale))
      .map((m) => ({
        id: m.code,
        name: m.name,
        description: m.url || undefined,
        assigned: assignedCodes.has(m.code),
      }));
  }, [available.data, assigned.data, selectedApp, formatLocale]);

  const onSave = async (
    changes: IGRPAssignmentChange[],
    // shortcut: the reason is not sent — the department add/remove API has no reason field; send it when the API takes one
    _reason: string,
  ) => {
    const codes = (on: boolean) =>
      changes.filter((c) => c.assigned === on).map((c) => c.id);
    const run = async (
      mutate: typeof addMenus.mutateAsync,
      menuCodes: string[],
    ) => {
      if (menuCodes.length === 0) return;
      const result = await mutate({
        appCode: selectedApp,
        departmentCode,
        menuCodes,
      });
      if (!result.success) throw new Error(result.error);
    };
    try {
      await run(addMenus.mutateAsync, codes(true));
      await run(removeMenus.mutateAsync, codes(false));
    } catch (error) {
      igrpToast({
        id: "departments.menus-save",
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
      <div className="flex flex-col gap-3">
        <IGRPLabel label={t("appLabel")} htmlFor="manage-menus-app" />
        <Select
          value={selectedApp}
          onValueChange={setSelectedApp}
          disabled={apps.isLoading}
        >
          <SelectTrigger id="manage-menus-app">
            <SelectValue placeholder={t("chooseApp")} />
          </SelectTrigger>
          <SelectContent>
            {sortedApps.map((app) => (
              <SelectItem key={app.code} value={app.code}>
                {app.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {apps.isError ? (
          <IGRPInlineError
            title={t("appsLoadError")}
            message={t("loadErrorHint")}
            retryLabel={t("retry")}
            onRetry={() => apps.refetch()}
          />
        ) : noApps ? (
          <IGRPEmptyState
            kind="no-data"
            title={t("noAppsTitle")}
            description={t("noAppsDescription")}
          />
        ) : isError ? (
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
            key={selectedApp}
            mode="batch"
            label={t("label")}
            items={items}
            loading={apps.isLoading || !selectedApp || loading}
            onSave={onSave}
          />
        )}
      </div>
    </IGRPFormDialog>
  );
}
