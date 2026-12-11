import { createElement } from "react";

import type { IGRPTreeViewItem } from "@igrp/igrp-framework-react-design-system";
import type { DepartmentDTO } from "@igrp/platform-access-management-client-ts";

import type { DepartmentWithChildren } from "./dept-tree-utils";

export type DeptTreeActions = {
  onEdit(dept: DepartmentDTO): void;
  onCreateSub(parent: DepartmentDTO): void;
  onDelete(dept: DepartmentDTO): void;
};

type Translate = (key: string, values?: Record<string, string>) => string;

export function toTreeViewItems(
  nodes: DepartmentWithChildren[],
  actions: DeptTreeActions,
  t: Translate,
): IGRPTreeViewItem[] {
  return nodes.map((dept) => ({
    id: dept.code,
    label: dept.name || dept.code,
    endContent:
      dept.status === "ACTIVE"
        ? undefined
        : createElement(
            "span",
            { className: "text-xs text-muted-foreground" },
            t("tree.inactive"),
          ),
    children: dept.children?.length
      ? toTreeViewItems(dept.children, actions, t)
      : undefined,
    actions: [
      {
        id: "edit",
        label: t("actions.edit"),
        iconName: "Pencil",
        onSelect: () => actions.onEdit(dept),
      },
      {
        id: "createSub",
        label: t("tree.createSub"),
        iconName: "FolderPlus",
        onSelect: () => actions.onCreateSub(dept),
      },
      {
        id: "delete",
        label: `${t("tree.delete")}…`,
        iconName: "Trash",
        tone: "destructive",
        onSelect: () => actions.onDelete(dept),
      },
    ],
  }));
}

export function countDepartments(depts: DepartmentDTO[]): {
  top: number;
  total: number;
} {
  const codes = new Set(depts.map((d) => d.code));
  return {
    top: depts.filter((d) => !d.parentCode || !codes.has(d.parentCode)).length,
    total: depts.length,
  };
}

export function collectIds(nodes: DepartmentWithChildren[]): string[] {
  return nodes.flatMap((n) => [n.code, ...collectIds(n.children ?? [])]);
}
