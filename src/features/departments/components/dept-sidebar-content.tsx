"use client";

import { useId } from "react";

import {
  Button,
  cn,
  IGRPEmptyState,
  IGRPIcon,
  IGRPListToolbarSearch,
  IGRPTreeView,
} from "@igrp/igrp-framework-react-design-system";
import type { DepartmentDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import {
  countDepartments,
  type DeptTreeActions,
  toTreeViewItems,
} from "../dept-tree-items";
import type { DepartmentWithChildren } from "../dept-tree-utils";

interface Props {
  filtered: DepartmentWithChildren[];
  searchTerm: string;
  onSearchChange(value: string): void;
  onCreate(): void;
  isFiltering: boolean;
  counts: { active: number; inactive: number };
  departments: DepartmentDTO[];
  actions: DeptTreeActions;
  expanded: string[];
  onExpandedChange(ids: string[]): void;
  selectedCode: string | null;
  onSelect(code: string): void;
}

export function DepartmentSidebarContent({
  filtered,
  searchTerm,
  onSearchChange,
  onCreate,
  isFiltering,
  counts,
  departments,
  actions,
  expanded,
  onExpandedChange,
  selectedCode,
  onSelect,
}: Props) {
  const t = useTranslations("departments");
  const titleId = useId();
  const emptyKey = searchTerm ? "sidebarNoResults" : "sidebarEmpty";
  const { top, total } = countDepartments(departments);
  const inactive =
    counts.inactive > 0
      ? t("sidebar.summaryWithInactive", {
          active: counts.active,
          inactive: counts.inactive,
        })
      : null;
  const nested =
    total > top ? t("sidebar.summaryNested", { top, total }) : null;
  const summary =
    nested && inactive
      ? `${nested} · ${inactive}`
      : (nested ?? inactive ?? t("sidebar.summary", { count: counts.active }));
  return (
    <div className="flex flex-col h-full min-w-0">
      <div className="flex flex-col min-w-0">
        <h2 id={titleId} className="text-xl font-bold tracking-tight truncate">
          {t("sidebar.title")}
        </h2>
        <p className="text-muted-foreground text-sm mb-4">{summary}</p>
        <Button onClick={onCreate} className="w-full sm:w-auto">
          <IGRPIcon
            iconName="Plus"
            aria-hidden
            className="size-4"
            strokeWidth={2}
          />
          {t("actions.newDepartment")}
        </Button>
      </div>

      <div className="mt-4">
        <div className="relative">
          <IGRPListToolbarSearch
            value={searchTerm}
            onValueChange={onSearchChange}
            placeholder={t("sidebar.searchPlaceholder")}
          />
          {isFiltering && (
            <>
              <IGRPIcon
                iconName="LoaderCircle"
                aria-hidden
                className="absolute right-9 top-1/2 transform -translate-y-1/2 size-4 text-muted-foreground animate-spin motion-reduce:animate-none"
              />
              <span role="status" aria-live="polite" className="sr-only">
                {t("sidebar.filtering")}
              </span>
            </>
          )}
        </div>
      </div>

      <div
        className={cn(
          "flex-1 mt-3 overflow-y-auto min-h-[200px] transition-opacity motion-reduce:transition-none",
          isFiltering ? "opacity-70" : "opacity-100",
        )}
      >
        <IGRPTreeView
          aria-labelledby={titleId}
          items={toTreeViewItems(
            filtered,
            actions,
            t as (key: string) => string,
          )}
          expandedIds={expanded}
          onExpandedChange={onExpandedChange}
          selectedId={selectedCode ?? undefined}
          onSelect={(item) => onSelect(item.id)}
          emptyState={
            <IGRPEmptyState
              kind={searchTerm ? "no-results" : "no-data"}
              title={t(`empty.${emptyKey}.title`)}
              description={t(`empty.${emptyKey}.body`)}
            />
          }
        />
      </div>
    </div>
  );
}
