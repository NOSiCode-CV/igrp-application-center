"use client";

import {
  useCallback,
  useDeferredValue,
  useMemo,
  useReducer,
  useState,
} from "react";

import {
  Button,
  IGRPEmptyState,
  IGRPIcon,
} from "@igrp/igrp-framework-react-design-system";
import type { DepartmentDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { closedDialog, dialogReducer } from "../dept-dialog-state";
import type { DepartmentWithChildren } from "../dept-tree-utils";
import { useDepartments } from "../use-departments";
import { useDepartmentTree } from "../use-dept-tree";
import { DepartmentDetail } from "./dept-detail";
import { DepartmentDialogs } from "./dept-dialogs";
import { DepartmentSidebar } from "./dept-sidebar";
import {
  DeptTreeContext,
  type DeptTreeContextValue,
} from "./dept-tree-context";
import { DeptTreeSkeleton } from "./dept-tree-skeleton";

export function DepartmentListTree() {
  const t = useTranslations("departments");
  const { data: departments, isLoading, error } = useDepartments();

  const counts = useMemo(
    () => ({
      active: departments?.filter((d) => d.status === "ACTIVE").length ?? 0,
      inactive: departments?.filter((d) => d.status !== "ACTIVE").length ?? 0,
    }),
    [departments],
  );

  const [searchTerm, setSearchTerm] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [explicitSelected, setExplicitSelected] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [dialog, dispatch] = useReducer(dialogReducer, closedDialog);

  const deferredSearchTerm = useDeferredValue(searchTerm);
  const isFiltering = searchTerm !== deferredSearchTerm;

  const { filtered } = useDepartmentTree(departments, deferredSearchTerm);

  // Derived: explicit user pick wins (if still present), otherwise default to first dept.
  const selectedCode =
    (explicitSelected && departments?.some((d) => d.code === explicitSelected)
      ? explicitSelected
      : departments?.[0]?.code) ?? null;

  // No second network round-trip — use the cached list.
  const selectedDepartment = useMemo<DepartmentDTO | undefined>(
    () => departments?.find((d) => d.code === selectedCode),
    [departments, selectedCode],
  );

  const select = useCallback((code: string) => {
    setExplicitSelected(code);
    setIsSidebarOpen(false);
  }, []);

  const toggle = useCallback((code: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(code) ? next.delete(code) : next.add(code);
      return next;
    });
  }, []);

  const onEdit = useCallback(
    (dept: DepartmentDTO) => dispatch({ type: "openEdit", dept }),
    [],
  );
  const onCreateSub = useCallback(
    (parent: DepartmentWithChildren) =>
      dispatch({ type: "openCreateSub", parent }),
    [],
  );
  const onDelete = useCallback(
    (code: string, name: string) =>
      dispatch({ type: "openDelete", code, name }),
    [],
  );

  const searchActive = deferredSearchTerm.length > 0;

  const treeCtx = useMemo<DeptTreeContextValue>(
    () => ({
      selectedCode,
      expanded,
      searchActive,
      select,
      toggle,
      onEdit,
      onCreateSub,
      onDelete,
    }),
    [
      selectedCode,
      expanded,
      searchActive,
      select,
      toggle,
      onEdit,
      onCreateSub,
      onDelete,
    ],
  );

  if (isLoading) return <DeptTreeSkeleton />;
  if (error) throw error;

  const showMainEmpty = !selectedDepartment && (departments?.length ?? 0) === 0;

  return (
    <DeptTreeContext value={treeCtx}>
      <div className="flex flex-col overflow-hidden">
        <div className="flex h-full">
          <DepartmentSidebar
            filtered={filtered}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            onCreate={() => dispatch({ type: "openCreate" })}
            isOpen={isSidebarOpen}
            onOpenChange={setIsSidebarOpen}
            isFiltering={isFiltering}
            counts={counts}
          />

          <div className="flex-1 overflow-y-auto">
            {showMainEmpty && (
              <IGRPEmptyState
                kind="first-time"
                title={t("empty.main.title")}
                description={t("empty.main.body")}
                action={
                  <Button onClick={() => dispatch({ type: "openCreate" })}>
                    <IGRPIcon
                      iconName="Plus"
                      aria-hidden
                      className="size-4"
                      strokeWidth={2}
                    />
                    {t("actions.newDepartment")}
                  </Button>
                }
              />
            )}
            {selectedDepartment && (
              <DepartmentDetail
                department={selectedDepartment}
                onEdit={onEdit}
                onManageApps={() => dispatch({ type: "openManageApps" })}
              />
            )}
          </div>
        </div>

        <DepartmentDialogs
          state={dialog}
          dispatch={dispatch}
          selectedCode={selectedCode ?? ""}
        />
      </div>
    </DeptTreeContext>
  );
}
