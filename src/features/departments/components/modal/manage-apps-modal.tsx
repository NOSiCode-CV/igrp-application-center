"use client";

import { useMemo, useRef, useState } from "react";

import { igrpCompare } from "@igrp/framework-next/i18n";
import { useIGRPFormat } from "@igrp/framework-next/i18n/client";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  cn,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  IGRPButton,
  IGRPIcon,
  Input,
  Skeleton,
  Switch,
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
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ManageAppsModal({
  departmentCode,
  open,
  onOpenChange,
}: ManageAppsModalProps) {
  const t = useTranslations("departments.manageApps");
  const serverError = useServerErrorMessage();
  const tActions = useTranslations("departments.actions");
  const tRoot = useTranslations("departments");
  const { formatLocale } = useIGRPFormat();
  const { igrpToast } = useIGRPToast();

  const [searchTerm, setSearchTerm] = useState("");
  const [processingApp, setProcessingApp] = useState<string | null>(null);
  const [appToRemove, setAppToRemove] = useState<{
    code: string;
    name: string;
  } | null>(null);

  const { data: availableApps, isLoading: loadingAvailable } =
    useDepartmentAvailableApps(departmentCode || "");
  const { data: assignedApps, isLoading: loadingAssigned } = useApplications({
    departmentCode: departmentCode || "",
  });
  const addApplicationsMutation = useAddApplicationsToDepartment();
  const removeApplicationsMutation = useRemoveApplicationsFromDepartment();

  const loading = loadingAvailable || loadingAssigned;

  // Derive a stable label map from the current query data — no ref mutation in
  // an effect. Both available and assigned apps are merged so items that move
  // between the two lists keep their labels even across refetches.
  const retainedAppsRef = useRef<
    (NonNullable<typeof availableApps>[number] & { isAssigned: boolean })[]
  >([]);
  const allApps = useMemo(() => {
    const byCode = new Map<string, NonNullable<typeof availableApps>[number]>();
    availableApps?.forEach((app) => {
      byCode.set(app.code, app);
    });
    assignedApps?.forEach((app) => {
      byCode.set(app.code, app);
    });

    // Guarantee label stability across a slow refetch: if both queries
    // momentarily yield no data, keep the last known list rather than blanking.
    // This is a render-time cache, not the effect-accumulator that was removed.
    if (byCode.size === 0) return retainedAppsRef.current;

    const assignedCodes = new Set(assignedApps?.map((app) => app.code));
    return Array.from(byCode.values())
      .map((app) => ({ ...app, isAssigned: assignedCodes.has(app.code) }))
      .sort((a, b) => igrpCompare(a.name, b.name, formatLocale));
  }, [availableApps, assignedApps, formatLocale]);
  retainedAppsRef.current = allApps;

  const filteredApps = useMemo(() => {
    if (!searchTerm) return allApps;

    const term = searchTerm.toLowerCase();
    return allApps.filter(
      (app) =>
        app.name.toLowerCase().includes(term) ||
        app.code.toLowerCase().includes(term) ||
        app.description?.toLowerCase().includes(term),
    );
  }, [allApps, searchTerm]);

  const handleToggleApp = async (
    appCode: string,
    currentlyAssigned: boolean,
  ) => {
    if (currentlyAssigned) {
      const app = allApps.find((a) => a.code === appCode);
      setAppToRemove({ code: appCode, name: app?.name || appCode });
    } else {
      await handleAddApp(appCode);
    }
  };

  const handleAddApp = async (appCode: string) => {
    setProcessingApp(appCode);
    try {
      const result = await addApplicationsMutation.mutateAsync({
        code: departmentCode,
        appCodes: [appCode],
      });

      if (!result.success) throw new Error(result.error);

      igrpToast({
        id: "departments.apps-add",
        type: "success",
        title: t("toast.addedTitle"),
      });
    } catch (error) {
      igrpToast({
        id: "departments.apps-add",
        type: "error",
        title: t("toast.addErrorTitle"),
        description:
          error instanceof Error
            ? serverError(error.message)
            : tRoot("unknownError"),
      });
    } finally {
      setProcessingApp(null);
    }
  };

  const handleConfirmRemove = async () => {
    if (!appToRemove) return;

    setProcessingApp(appToRemove.code);
    try {
      const result = await removeApplicationsMutation.mutateAsync({
        code: departmentCode,
        appCodes: [appToRemove.code],
      });

      if (!result.success) throw new Error(result.error);

      igrpToast({
        id: "departments.apps-remove",
        type: "success",
        title: t("toast.removedTitle"),
      });

      setAppToRemove(null);
    } catch (error) {
      igrpToast({
        id: "departments.apps-remove",
        type: "error",
        title: t("toast.removeErrorTitle"),
        description:
          error instanceof Error
            ? serverError(error.message)
            : tRoot("unknownError"),
      });
    } finally {
      setProcessingApp(null);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          showCloseButton={false}
          className="sm:min-w-2xl max-h-[85vh] overflow-hidden flex flex-col"
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <IGRPIcon
                iconName="AppWindow"
                aria-hidden
                className="size-5"
                strokeWidth={2}
              />
              {t("title")}
            </DialogTitle>
            <DialogDescription>{t("description")}</DialogDescription>
          </DialogHeader>

          <div className="pb-4">
            <div className="relative">
              <IGRPIcon
                iconName="Search"
                aria-hidden
                className="absolute left-2.5 top-2.5 size-4 text-muted-foreground"
              />
              <Input
                type="search"
                aria-label={t("searchLabel")}
                autoComplete="off"
                placeholder={t("searchPlaceholder")}
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pr-1">
            {loading ? (
              <div className="flex flex-col gap-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton loader
                  <Skeleton key={i} className="h-20 rounded-lg" />
                ))}
              </div>
            ) : filteredApps.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <IGRPIcon
                  iconName="AppWindow"
                  aria-hidden
                  className="size-16 mb-4 opacity-20"
                  strokeWidth={1.5}
                />
                <p className="font-semibold text-lg">{t("emptyTitle")}</p>
                <p className="text-sm mt-1">
                  {searchTerm ? t("emptySearch") : t("emptyNone")}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {filteredApps.map((app) => (
                  <div
                    key={app.code}
                    className={cn(
                      "group relative rounded-lg border",
                      app.isAssigned
                        ? "bg-primary/5 border-primary/20 hover:border-primary/40 hover:bg-primary/10"
                        : "bg-muted/30 border-muted hover:border-accent hover:bg-muted/50",
                    )}
                  >
                    <div className="flex items-center gap-4 p-4">
                      <div
                        className={cn(
                          "flex items-center justify-center size-12 rounded-lg shrink-0 transition-colors",
                          app.isAssigned
                            ? "bg-primary/10 text-link"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        <IGRPIcon
                          iconName="AppWindow"
                          aria-hidden
                          className="size-6"
                          strokeWidth={2}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-sm truncate">
                            {app.name}
                          </h4>
                          <Badge
                            variant={app.isAssigned ? "default" : "secondary"}
                            className="text-[10px] px-1.5 py-0.5 shrink-0"
                          >
                            {app.type}
                          </Badge>
                        </div>
                        {app.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {app.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="flex flex-col items-end gap-0.5">
                          <span
                            className={cn(
                              "text-[10px] font-medium uppercase tracking-wider transition-colors",
                              app.isAssigned
                                ? "text-link"
                                : "text-muted-foreground",
                            )}
                          >
                            {app.isAssigned ? t("added") : t("available")}
                          </span>
                          {app.isAssigned && (
                            <div className="flex items-center gap-1 text-[10px] text-link">
                              <div className="size-1.5 rounded-full bg-success" />
                              {t("active")}
                            </div>
                          )}
                        </div>
                        <Switch
                          checked={app.isAssigned}
                          onCheckedChange={() =>
                            handleToggleApp(app.code, app.isAssigned)
                          }
                          disabled={processingApp !== null}
                          aria-label={
                            app.isAssigned
                              ? t("removeAria", { name: app.name })
                              : t("addAria", { name: app.name })
                          }
                          className={cn(
                            "data-[state=checked]:bg-success",
                            processingApp === app.code && "opacity-50",
                          )}
                        />
                      </div>
                    </div>

                    {processingApp === app.code && (
                      <div className="absolute inset-0 bg-background/50 backdrop-blur-[1px] rounded-lg flex items-center justify-center">
                        <div
                          role="status"
                          className="flex items-center gap-2 text-sm font-medium"
                        >
                          <IGRPIcon
                            iconName="LoaderCircle"
                            aria-hidden
                            className="size-4 animate-spin motion-reduce:animate-none"
                            strokeWidth={2}
                          />
                          {tActions("processing")}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-between items-center py-4 ">
            <div className="text-sm text-muted-foreground">
              {t.rich("summary", {
                added: filteredApps.filter((app) => app.isAssigned).length,
                total: filteredApps.length,
                b: (chunks) => <span className="font-medium">{chunks}</span>,
              })}
            </div>

            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={processingApp !== null}
              className="gap-2"
            >
              <IGRPIcon
                iconName="X"
                aria-hidden
                className="size-4"
                strokeWidth={2}
              />
              {tActions("close")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!appToRemove}
        onOpenChange={(open) => !open && setAppToRemove(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <IGRPIcon
                iconName="AlertTriangle"
                aria-hidden
                className="size-5 text-destructive"
                strokeWidth={2}
              />
              {t("removeTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t.rich("removeDescription", {
                name: appToRemove?.name ?? "",
                b: (chunks) => (
                  <strong className="text-foreground">{chunks}</strong>
                ),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <IGRPButton
              disabled={processingApp !== null}
              variant="outline"
              onClick={() => {
                setAppToRemove(null);
              }}
              type="button"
              showIcon
              iconPlacement="start"
              iconName="X"
            >
              {tActions("cancel")}
            </IGRPButton>
            <IGRPButton
              onClick={handleConfirmRemove}
              disabled={processingApp !== null}
              className="bg-destructive hover:bg-destructive/90 gap-2 text-white"
            >
              {processingApp ? (
                <>
                  <IGRPIcon
                    iconName="LoaderCircle"
                    aria-hidden
                    className="size-4 animate-spin motion-reduce:animate-none"
                    strokeWidth={2}
                  />
                  {tActions("removing")}
                </>
              ) : (
                <>
                  <IGRPIcon
                    iconName="Trash"
                    aria-hidden
                    className="size-4"
                    strokeWidth={2}
                  />
                  {tActions("remove")}
                </>
              )}
            </IGRPButton>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
