import {
  cn,
  IGRPIcon,
  IGRPRowActions,
  IGRPStatusBadge,
  TableCell,
  TableRow,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { useStatusLabel } from "@/i18n/status";
import { entityStatus } from "@/lib/utilities";

import { useRoleTree } from "./role-tree-context";
import type { RoleWithChildren } from "./role-tree-list";

export function RoleTreeRow({
  role,
  level = 0,
  ancestorCodes,
}: {
  role: RoleWithChildren;
  level?: number;
  ancestorCodes?: ReadonlySet<string>;
}) {
  const {
    expandedRoles,
    toggleExpand,
    handleEdit,
    handleNewSubRole,
    handlePermissions,
    handleDelete,
  } = useRoleTree();
  const t = useTranslations("roles.row");
  const tl = useTranslations("roles.list");
  const statusLabel = useStatusLabel();
  const hasChildren = role.children && role.children.length > 0;
  const isExpanded = expandedRoles.has(role.code);

  return (
    <>
      <TableRow className={cn(level > 0 && "bg-muted/30")}>
        <TableCell className="font-medium">
          <div
            className="flex items-center gap-2"
            style={{ paddingLeft: `${level * 1.5}rem` }}
          >
            {hasChildren ? (
              <button
                onClick={() => toggleExpand(role.code)}
                className="size-5 flex items-center justify-center hover:bg-accent rounded transition-colors shrink-0 focus-visible:focus-ring"
                type="button"
                aria-expanded={isExpanded}
                aria-label={isExpanded ? t("collapse") : t("expand")}
              >
                <IGRPIcon
                  iconName="ChevronRight"
                  aria-hidden
                  className={cn(
                    "size-4 transition-transform motion-reduce:transition-none",
                    isExpanded && "rotate-90",
                  )}
                  strokeWidth={2}
                />
              </button>
            ) : (
              <div className="w-5" />
            )}

            <IGRPIcon
              iconName="ShieldCheck"
              aria-hidden
              className="size-4 text-link shrink-0"
              strokeWidth={2}
            />

            <span>{role.name}</span>
          </div>
        </TableCell>

        <TableCell>{role.description || tl("noDescription")}</TableCell>

        <TableCell className="whitespace-nowrap">
          <IGRPStatusBadge
            status={entityStatus(role.status)}
            label={statusLabel(role.status)}
          />
        </TableCell>

        <TableCell>
          <IGRPRowActions
            itemLabel={role.name || role.code}
            actions={[
              {
                id: "edit",
                label: t("edit"),
                iconName: "Pencil",
                onSelect: () => handleEdit(role),
              },
              {
                id: "create-sub-role",
                label: t("createSubRole"),
                iconName: "Plus",
                onSelect: () => handleNewSubRole(role),
              },
              {
                id: "permissions",
                label: t("permissions"),
                iconName: "ShieldCheck",
                onSelect: () => handlePermissions(role),
              },
              {
                id: "delete",
                label: t("delete"),
                iconName: "Trash",
                tone: "destructive",
                onSelect: () => handleDelete(role.code, role.name || role.code),
              },
            ]}
          />
        </TableCell>
      </TableRow>

      {hasChildren &&
        isExpanded &&
        role.children?.map((child) =>
          // Skip any child already in the render path — guards against a
          // malformed cycle causing infinite recursion.
          ancestorCodes?.has(child.code) ? null : (
            <RoleTreeRow
              key={child.code}
              role={child}
              level={level + 1}
              ancestorCodes={new Set(ancestorCodes ?? []).add(role.code)}
            />
          ),
        )}
    </>
  );
}
