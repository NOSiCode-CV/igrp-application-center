"use client";

import {
  useCallback,
  useDeferredValue,
  useMemo,
  useReducer,
  useState,
} from "react";

import {
  IGRPButton,
  IGRPEmptyState,
  IGRPLoadingState,
  IGRPPageHeader,
} from "@igrp/igrp-framework-react-design-system";
import type { DepartmentDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import {
  PAGE_HEADER_ACTIONS_CLASS,
  PAGE_HEADER_PROPS,
} from "@/lib/page-header";

import { closedDialog, dialogReducer } from "../dept-dialog-state";
import { collectIds, type DeptTreeActions } from "../dept-tree-items";
import { useDepartments } from "../use-departments";
import { useDepartmentTree } from "../use-dept-tree";
import { useIsWide } from "../use-is-wide";
import { DepartmentDetail } from "./dept-detail";
import { DepartmentDialogs } from "./dept-dialogs";
import { DepartmentSidebar } from "./dept-sidebar";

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
  const [expanded, setExpanded] = useState<string[]>([]);
  const [explicitSelected, setExplicitSelected] = useState<string | null>(null);
  // The inline panel renders nothing when closed, so each mode keeps its own state.
  const isWide = useIsWide();
  const [wideOpen, setWideOpen] = useState(true);
  const [narrowOpen, setNarrowOpen] = useState(false);
  const [dialog, dispatch] = useReducer(dialogReducer, closedDialog);

  const deferredSearchTerm = useDeferredValue(searchTerm);
  const isFiltering = searchTerm !== deferredSearchTerm;

  const searching = deferredSearchTerm.length > 0;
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
    setNarrowOpen(false);
  }, []);

  const actions = useMemo<DeptTreeActions>(
    () => ({
      onEdit: (dept) => dispatch({ type: "openEdit", dept }),
      onCreateSub: (parent) => dispatch({ type: "openCreateSub", parent }),
      onDelete: (dept) => dispatch({ type: "openDelete", dept }),
    }),
    [],
  );

  const isEmpty = !isLoading && (departments?.length ?? 0) === 0;
  const openCreate = () => dispatch({ type: "openCreate" });
  const createButton = (
    <IGRPButton showIcon iconName="Plus" onClick={openCreate}>
      {t("actions.newDepartment")}
    </IGRPButton>
  );

  if (error) throw error;

  const parentName = selectedDepartment?.parentCode
    ? departments?.find((d) => d.code === selectedDepartment.parentCode)?.name
    : undefined;

  return (
    <div className="flex flex-col gap-6">
      <IGRPPageHeader
        {...PAGE_HEADER_PROPS}
        title={t("page.title")}
        description={t("page.description")}
        showBackButton
        urlBackButton="/settings"
      >
        {!isEmpty && !isLoading && (
          <div className={PAGE_HEADER_ACTIONS_CLASS}>{createButton}</div>
        )}
      </IGRPPageHeader>

      {isLoading ? (
        <IGRPLoadingState
          label={t("sidebar.loading")}
          variant="tree"
          showLabel
          delayMs={0}
        />
      ) : isEmpty ? (
        <IGRPEmptyState
          kind="first-time"
          title={t("empty.sidebarEmpty.title")}
          description={t("empty.sidebarEmpty.body")}
          action={createButton}
        />
      ) : (
        <div className="flex flex-col overflow-hidden">
          <DepartmentSidebar
            filtered={filtered}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            currentName={selectedDepartment?.name ?? ""}
            isOpen={isWide ? wideOpen : narrowOpen}
            onOpenChange={isWide ? setWideOpen : setNarrowOpen}
            isFiltering={isFiltering}
            counts={counts}
            departments={departments ?? []}
            actions={actions}
            expanded={searching ? collectIds(filtered) : expanded}
            // While searching every branch is open; keep the saved ones untouched.
            onExpandedChange={searching ? () => {} : setExpanded}
            selectedCode={selectedCode}
            onSelect={select}
          >
            <div className="flex-1 overflow-y-auto">
              {selectedDepartment && (
                <DepartmentDetail
                  department={selectedDepartment}
                  parentName={parentName}
                  actions={actions}
                  onManageApps={() => dispatch({ type: "openManageApps" })}
                />
              )}
            </div>
          </DepartmentSidebar>
        </div>
      )}

      <DepartmentDialogs
        state={dialog}
        dispatch={dispatch}
        selectedCode={selectedCode ?? ""}
        selectedName={selectedDepartment?.name ?? ""}
      />
    </div>
  );
}
