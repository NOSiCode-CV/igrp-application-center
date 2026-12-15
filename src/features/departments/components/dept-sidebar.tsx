"use client";

import { type ReactNode, useId } from "react";

import {
  Button,
  IGRPIcon,
  IGRPResponsivePanel,
} from "@igrp/igrp-framework-react-design-system";
import type { DepartmentDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import type { DeptTreeActions } from "../dept-tree-items";
import type { DepartmentWithChildren } from "../dept-tree-utils";
import { DepartmentSidebarContent } from "./dept-sidebar-content";

interface Props {
  filtered: DepartmentWithChildren[];
  searchTerm: string;
  onSearchChange(value: string): void;
  /** The selected department: the phone trigger shows it. */
  currentName: string;
  isOpen: boolean;
  onOpenChange(open: boolean): void;
  isFiltering: boolean;
  counts: { active: number; inactive: number };
  departments: DepartmentDTO[];
  actions: DeptTreeActions;
  expanded: string[];
  onExpandedChange(ids: string[]): void;
  selectedCode: string | null;
  onSelect(code: string): void;
  /** The detail, rendered beside the panel. */
  children: ReactNode;
}

export function DepartmentSidebar({
  currentName,
  isOpen,
  onOpenChange,
  children,
  ...contentProps
}: Props) {
  const t = useTranslations("departments.sidebar");
  const triggerId = useId();

  return (
    <div className="flex h-full flex-col">
      <Button
        id={triggerId}
        type="button"
        variant="outline"
        className="mb-4 h-auto min-h-11 w-full justify-start sm:w-auto sm:self-start"
        onClick={() => onOpenChange(!isOpen)}
      >
        <IGRPIcon
          iconName="Menu"
          aria-hidden
          className="size-4"
          strokeWidth={2}
        />
        {/* Under 640 px the trigger names the current department (board O1). */}
        <span className="flex min-w-0 flex-col items-start text-left sm:hidden">
          <span className="text-xs font-normal text-muted-foreground">
            {t("current")}
          </span>
          <span className="truncate">{currentName || t("title")}</span>
        </span>
        <span className="hidden sm:inline">{t("title")}</span>
      </Button>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <IGRPResponsivePanel
          side="left"
          breakpoint="lg"
          trigger={triggerId}
          title={t("title")}
          open={isOpen}
          onOpenChange={onOpenChange}
          // The phone drawer is full width at 78% of the height; the Sheet and the column are 320 px.
          className="max-sm:h-[78dvh] sm:w-80"
        >
          <DepartmentSidebarContent {...contentProps} />
        </IGRPResponsivePanel>
        {children}
      </div>
    </div>
  );
}
