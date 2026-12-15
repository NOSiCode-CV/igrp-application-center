"use client";

import { useMemo, useState } from "react";

import { useIGRPFormat } from "@igrp/framework-next/i18n/client";
import {
  Button,
  cn,
  IGRPAlertDialog,
  IGRPEmptyState,
  IGRPIcon,
  IGRPInlineError,
  IGRPListToolbarSearch,
  IGRPLoadingState,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import {
  useAddPermissionsToDepartment,
  useAvailablePermissions,
  useDepartmentPermissions,
  useRemovePermissionsFromDepartment,
} from "@/features/departments/use-departments";
import { useServerErrorMessage } from "@/i18n/server-error";

import { ManageResourcesModal } from "./resource-manage-modal";

interface PermissionListProps {
  departmentCode: string;
  departmentName?: string;
}

export function PermissionList({
  departmentCode,
  departmentName,
}: PermissionListProps) {
  const t = useTranslations("permissions");
  const tActions = useTranslations("common.actions");
  const serverError = useServerErrorMessage();
  const { compare } = useIGRPFormat();
  const { igrpToast } = useIGRPToast();
  const [openManageResources, setOpenManageResources] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [permissionToRevoke, setPermissionToRevoke] = useState<string | null>(
    null,
  );
  const [processingPermission, setProcessingPermission] = useState<
    string | null
  >(null);

  const available = useAvailablePermissions(departmentCode);
  const assigned = useDepartmentPermissions(departmentCode);
  const { data: availablePermissions, isLoading: isLoadingAvailable } =
    available;
  const { data: departmentPermissions, isLoading: isLoadingDepartment } =
    assigned;

  const addPermissions = useAddPermissionsToDepartment();
  const removePermissions = useRemovePermissionsFromDepartment();

  const isLoading = isLoadingAvailable || isLoadingDepartment;

  const allPermissions = useMemo(() => {
    const permissionsMap = new Map();

    availablePermissions?.forEach((perm) => {
      permissionsMap.set(perm.name, {
        ...perm,
        isAssigned: false,
      });
    });

    departmentPermissions?.forEach((perm) => {
      permissionsMap.set(perm.name, {
        ...perm,
        isAssigned: true,
      });
    });

    return Array.from(permissionsMap.values()).sort((a, b) =>
      compare(a.name, b.name),
    );
  }, [availablePermissions, departmentPermissions, compare]);

  const filteredPermissions = useMemo(() => {
    if (!searchTerm) return allPermissions;

    const term = searchTerm.toLowerCase();
    return allPermissions.filter(
      (perm) =>
        perm.name.toLowerCase().includes(term) ||
        perm.description?.toLowerCase().includes(term),
    );
  }, [allPermissions, searchTerm]);

  const handleTogglePermission = async (
    permissionName: string,
    isEnabled: boolean,
  ) => {
    setProcessingPermission(permissionName);
    try {
      if (isEnabled) {
        const result = await addPermissions.mutateAsync({
          departmentCode,
          permissionCodes: [permissionName],
        });
        if (!result.success) throw new Error(result.error);
        igrpToast({
          id: `permissions.toggle-${permissionName}`,
          type: "success",
          title: t("toast.addedTitle"),
        });
      } else {
        const result = await removePermissions.mutateAsync({
          departmentCode,
          permissionCodes: [permissionName],
        });
        if (!result.success) throw new Error(result.error);
        igrpToast({
          id: `permissions.toggle-${permissionName}`,
          type: "success",
          title: t("toast.removedTitle"),
        });
      }
    } catch (error) {
      igrpToast({
        id: `permissions.toggle-${permissionName}`,
        type: "error",
        title: t("toast.errorTitle"),
        description:
          error instanceof Error
            ? serverError(error.message)
            : t("toast.unknownError"),
      });
      // Rethrown so the revoke dialog stays open (R20).
      throw error;
    } finally {
      setProcessingPermission(null);
    }
  };

  if (isLoading) {
    return <IGRPLoadingState label={t("list.loading")} showLabel />;
  }

  if (available.isError || assigned.isError) {
    return (
      <IGRPInlineError
        message={t("list.loadError")}
        onRetry={() =>
          Promise.all([
            available.isError && available.refetch(),
            assigned.isError && assigned.refetch(),
          ])
        }
      />
    );
  }

  const permissionEmpty = allPermissions.length === 0;

  return (
    <>
      <div className="flex flex-col gap-6 min-w-0">
        <div>
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <div className="leading-none font-semibold">
                {t("list.title")}
              </div>
              <div className="text-muted-foreground text-sm">
                {t("list.subtitle")}
              </div>
            </div>
            {!permissionEmpty && (
              <div className="flex justify-end shrink-0">
                <Button
                  variant="outline"
                  onClick={() => setOpenManageResources(true)}
                >
                  <IGRPIcon
                    iconName="Shield"
                    aria-hidden
                    className="size-4"
                    strokeWidth={2}
                  />
                  {t("list.manageResources")}
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row items-start gap-4 w-full min-w-0">
            <div className="relative w-full max-w-full">
              <IGRPListToolbarSearch
                value={searchTerm}
                onValueChange={setSearchTerm}
                placeholder={t("list.searchPlaceholder")}
              />
            </div>
          </div>

          {permissionEmpty ? (
            <IGRPEmptyState
              kind="first-time"
              title={t("list.emptyTitle")}
              description={t("list.emptyDescription")}
              action={
                <Button
                  variant="outline"
                  onClick={() => setOpenManageResources(true)}
                >
                  <IGRPIcon
                    iconName="Shield"
                    aria-hidden
                    className="size-4"
                    strokeWidth={2}
                  />
                  {t("list.manageResources")}
                </Button>
              }
            />
          ) : filteredPermissions.length === 0 ? (
            <IGRPEmptyState
              kind="no-results"
              title={t("list.noResultsTitle", { query: searchTerm.trim() })}
              action={
                <Button variant="outline" onClick={() => setSearchTerm("")}>
                  {tActions("clearSearch")}
                </Button>
              }
            />
          ) : (
            <div className="w-full min-w-0">
              <div className="rounded-md border overflow-x-auto">
                <Table className="min-w-full">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="whitespace-nowrap">
                        {t("list.columnPermission")}
                      </TableHead>
                      <TableHead className="whitespace-nowrap">
                        {t("list.columnDescription")}
                      </TableHead>
                      <TableHead className="whitespace-nowrap text-right">
                        {t("list.columnActive")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPermissions.map((permission) => {
                      const isProcessing =
                        processingPermission === permission.name;

                      return (
                        <TableRow key={permission.id}>
                          <TableCell className="font-medium whitespace-nowrap">
                            {permission.name}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {permission.description || t("list.noDescription")}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              {isProcessing && (
                                <IGRPIcon
                                  iconName="LoaderCircle"
                                  aria-hidden
                                  className="size-4 animate-spin motion-reduce:animate-none text-muted-foreground"
                                  strokeWidth={2}
                                />
                              )}
                              <Switch
                                checked={permission.isAssigned}
                                disabled={processingPermission !== null}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    // The toast already shows the failure.
                                    handleTogglePermission(
                                      permission.name,
                                      true,
                                    ).catch(() => {});
                                  } else {
                                    setPermissionToRevoke(permission.name);
                                  }
                                }}
                                aria-label={
                                  permission.isAssigned
                                    ? t("list.removeLabel", {
                                        name: permission.name,
                                      })
                                    : t("list.addLabel", {
                                        name: permission.name,
                                      })
                                }
                                className={cn(
                                  "data-[state=checked]:bg-success",
                                  isProcessing && "opacity-50",
                                )}
                              />
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </div>
      </div>

      <ManageResourcesModal
        departmentCode={departmentCode}
        departmentName={departmentName}
        open={openManageResources}
        onOpenChange={setOpenManageResources}
      />

      <IGRPAlertDialog
        open={permissionToRevoke !== null}
        onOpenChange={(open) => {
          if (!open) setPermissionToRevoke(null);
        }}
        title={t("revoke.title")}
        description={
          permissionToRevoke
            ? t("revoke.description", {
                name: permissionToRevoke,
                department: departmentName ?? departmentCode,
              })
            : ""
        }
        onAction={async () => {
          if (!permissionToRevoke) return;
          await handleTogglePermission(permissionToRevoke, false);
          setPermissionToRevoke(null);
        }}
        cancelLabel={t("revoke.cancel")}
        actionLabel={t("revoke.confirm")}
        iconName="ShieldOff"
        variant="destructive"
      />
    </>
  );
}
