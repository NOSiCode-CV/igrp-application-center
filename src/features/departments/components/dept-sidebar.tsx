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
  onCreate(): void;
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
        className="mb-4 w-full lg:w-auto lg:self-start"
        onClick={() => onOpenChange(!isOpen)}
      >
        <IGRPIcon
          iconName="Menu"
          aria-hidden
          className="size-4"
          strokeWidth={2}
        />
        {t("title")}
      </Button>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <IGRPResponsivePanel
          side="left"
          breakpoint="lg"
          trigger={triggerId}
          title={t("title")}
          open={isOpen}
          onOpenChange={onOpenChange}
          className="w-80"
        >
          <DepartmentSidebarContent {...contentProps} />
        </IGRPResponsivePanel>
        {children}
      </div>
    </div>
  );
}
