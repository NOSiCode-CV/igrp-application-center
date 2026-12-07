"use client";

import { useEffect, useMemo, useState } from "react";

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
import type { ResourceDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { useServerErrorMessage } from "@/i18n/server-error";

type ResourceWithAssignment = ResourceDTO & { isAssigned: boolean };

import {
  useAddResourcesToDepartment,
  useAvailableResources,
  useDepartmentResources,
  useRemoveResourcesFromDepartment,
} from "@/features/departments/use-departments";
import { useStatusLabel } from "@/i18n/status";
import { statusClass } from "@/lib/utilities";

interface ManageResourcesModalProps {
  departmentCode: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ManageResourcesModal({
  departmentCode,
  open,
  onOpenChange,
}: ManageResourcesModalProps) {
  const t = useTranslations("permissions.resources");
  const serverError = useServerErrorMessage();
  const statusLabel = useStatusLabel();
  const { compare } = useIGRPFormat();
  const { igrpToast } = useIGRPToast();

  const [searchTerm, setSearchTerm] = useState("");
  const [processingResource, setProcessingResource] = useState<string | null>(
    null,
  );
  const [resourceToRemove, setResourceToRemove] = useState<{
    code: string;
    name: string;
    description?: string;
  } | null>(null);

  const { data: availableResources, isLoading: loadingAvailable } =
    useAvailableResources(departmentCode);
  const { data: assignedResources, isLoading: loadingAssigned } =
    useDepartmentResources(departmentCode);

  const addResourcesMutation = useAddResourcesToDepartment();
  const removeResourcesMutation = useRemoveResourcesFromDepartment();

  const loading = loadingAvailable || loadingAssigned;

  useEffect(() => {
    if (open) {
      setSearchTerm("");
    }
  }, [open]);

  const allResources = useMemo(() => {
    const available = availableResources || [];
    const assigned = assignedResources || [];

    const resourceMap = new Map<string, ResourceWithAssignment>();

    available.forEach((resource: ResourceDTO) => {
      resourceMap.set(resource.name, { ...resource, isAssigned: false });
    });

    assigned.forEach((resource: ResourceDTO) => {
      resourceMap.set(resource.name, { ...resource, isAssigned: true });
    });

    return Array.from(resourceMap.values()).sort((a, b) =>
      compare(a.name, b.name),
    );
  }, [availableResources, assignedResources, compare]);

  const handleToggleResource = async (
    resource: ResourceWithAssignment,
    currentlyAssigned: boolean,
  ) => {
    if (currentlyAssigned) {
      setResourceToRemove({
        code: resource.name,
        name: resource.name,
        description: resource.description,
      });
    } else {
      await handleAddResource(resource.name);
    }
  };

  const handleAddResource = async (resourceCode: string) => {
    setProcessingResource(resourceCode);
    try {
      await addResourcesMutation.mutateAsync({
        departmentCode,
        resourceCodes: [resourceCode],
      });

      igrpToast({
        id: "permissions.resource-add",
        type: "success",
        title: t("toast.addedTitle"),
      });
    } catch (error) {
      igrpToast({
        id: "permissions.resource-add",
        type: "error",
        title: t("toast.addErrorTitle"),
        description:
          error instanceof Error
            ? serverError(error.message)
            : t("toast.unknownError"),
      });
    } finally {
      setProcessingResource(null);
    }
  };

  const handleConfirmRemove = async () => {
    if (!resourceToRemove) return;

    setProcessingResource(resourceToRemove.code);
    try {
      await removeResourcesMutation.mutateAsync({
        departmentCode,
        resourceCodes: [resourceToRemove.code],
      });

      igrpToast({
        id: "permissions.resource-remove",
        type: "success",
        title: t("toast.removedTitle"),
      });

      setResourceToRemove(null);
    } catch (error) {
      igrpToast({
        id: "permissions.resource-remove",
        type: "error",
        title: t("toast.removeErrorTitle"),
        description:
          error instanceof Error
            ? serverError(error.message)
            : t("toast.unknownError"),
      });
    } finally {
      setProcessingResource(null);
    }
  };

  const filteredResources = useMemo(() => {
    if (!searchTerm) return allResources;

    const term = searchTerm.toLowerCase();
    return allResources.filter(
      (resource) =>
        resource.name.toLowerCase().includes(term) ||
        resource.description?.toLowerCase().includes(term) ||
        resource.type.toLowerCase().includes(term),
    );
  }, [allResources, searchTerm]);

  // A render function, not a nested component: a component defined here would
  // get a new identity each render and remount every row.
  const renderResourceItem = (resource: ResourceWithAssignment) => {
    const isAssigned = resource.isAssigned;

    return (
      <div
        key={resource.id || resource.name}
        className={cn(
          "group relative rounded-lg border transition-all duration-200",
          isAssigned
            ? "bg-primary/5 border-primary/20 hover:border-primary/40 hover:bg-primary/10"
            : "bg-muted/30 border-muted hover:border-accent hover:bg-muted/50",
        )}
      >
        <div className="flex items-center gap-3 p-3">
          <div
            className={cn(
              "flex items-center justify-center size-10 rounded-lg shrink-0 transition-colors",
              isAssigned
                ? "bg-primary/10 text-link"
                : "bg-muted text-muted-foreground",
            )}
          >
            <IGRPIcon
              iconName="Shield"
              aria-hidden
              className="size-5"
              strokeWidth={2}
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <h4 className="font-semibold text-sm truncate">
                {resource.name}
              </h4>
              <Badge
                variant="outline"
                className="text-[10px] px-1.5 py-0.5 shrink-0"
              >
                {resource.type}
              </Badge>
              {resource.status && (
                <Badge
                  className={cn(
                    statusClass(resource.status),
                    "text-[10px] px-1.5 py-0.5 shrink-0",
                  )}
                >
                  {statusLabel(resource.status)}
                </Badge>
              )}
            </div>
            {resource.description && (
              <p className="text-xs text-muted-foreground truncate">
                {resource.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex flex-col items-end gap-0.5">
              <span
                className={cn(
                  "text-[10px] font-medium uppercase tracking-wider transition-colors",
                  isAssigned ? "text-link" : "text-muted-foreground",
                )}
              >
                {isAssigned ? t("added") : t("available")}
              </span>
              {isAssigned && (
                <div className="flex items-center gap-1 text-[10px] text-link">
                  <div className="size-1.5 rounded-full bg-success" />
                  {t("active")}
                </div>
              )}
            </div>
            <Switch
              checked={isAssigned}
              onCheckedChange={() => handleToggleResource(resource, isAssigned)}
              disabled={processingResource !== null}
              aria-label={
                isAssigned
                  ? t("removeLabel", { name: resource.name })
                  : t("addLabel", { name: resource.name })
              }
              className={cn(
                "data-[state=checked]:bg-success",
                processingResource === resource.name && "opacity-50",
              )}
            />
          </div>
        </div>

        {processingResource === resource.name && (
          <div className="absolute inset-0 bg-background/50 backdrop-blur-[1px] rounded-lg flex items-center justify-center">
            <div className="flex items-center gap-2 text-sm font-medium">
              <IGRPIcon
                iconName="LoaderCircle"
                aria-hidden
                className="size-4 animate-spin motion-reduce:animate-none"
                strokeWidth={2}
              />
              {t("processing")}
            </div>
          </div>
        )}
      </div>
    );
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
                iconName="Shield"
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
            ) : filteredResources.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <IGRPIcon
                  iconName="Shield"
                  aria-hidden
                  className="size-16 mb-4 opacity-20"
                  strokeWidth={1.5}
                />
                <p className="font-semibold text-lg">{t("emptyTitle")}</p>
                <p className="text-sm mt-1">
                  {searchTerm ? t("emptyFiltered") : t("emptyNone")}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {filteredResources.map(renderResourceItem)}
              </div>
            )}
          </div>

          <div className="flex justify-between items-center py-4">
            <div className="text-sm text-muted-foreground">
              {t("summary", {
                assigned: filteredResources.filter((r) => r.isAssigned).length,
                total: filteredResources.length,
              })}
            </div>

            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={processingResource !== null}
              className="gap-2"
            >
              <IGRPIcon
                iconName="X"
                aria-hidden
                className="size-4"
                strokeWidth={2}
              />
              {t("close")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!resourceToRemove}
        onOpenChange={(open) => !open && setResourceToRemove(null)}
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
              {t("remove.title")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t.rich("remove.description", {
                name: resourceToRemove?.name ?? "",
                strong: (chunks) => (
                  <strong className="text-foreground">{chunks}</strong>
                ),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <IGRPButton
              disabled={processingResource !== null}
              variant="outline"
              onClick={() => setResourceToRemove(null)}
              type="button"
              showIcon
              iconPlacement="start"
              iconName="X"
            >
              {t("remove.cancel")}
            </IGRPButton>
            <IGRPButton
              onClick={handleConfirmRemove}
              disabled={processingResource !== null}
              className="bg-destructive hover:bg-destructive/90 text-white gap-2"
            >
              {processingResource ? (
                <>
                  <IGRPIcon
                    iconName="LoaderCircle"
                    aria-hidden
                    className="size-4 animate-spin motion-reduce:animate-none"
                    strokeWidth={2}
                  />
                  {t("remove.loading")}
                </>
              ) : (
                <>
                  <IGRPIcon
                    iconName="Trash"
                    aria-hidden
                    className="size-4"
                    strokeWidth={2}
                  />
                  {t("remove.confirm")}
                </>
              )}
            </IGRPButton>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
