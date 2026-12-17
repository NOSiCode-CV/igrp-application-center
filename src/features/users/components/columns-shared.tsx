"use client";

import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import {
  type Column,
  type ColumnDef,
  IGRPDataTableFacetedFilterFn,
  IGRPDataTableHeaderDefault,
  IGRPDataTableHeaderSortToggle,
  type IGRPStatus,
  IGRPStatusBadge,
  IGRPUserAvatar,
  type Row,
} from "@igrp/igrp-framework-react-design-system";
import type { RowData } from "@tanstack/react-table";

import { getInitials } from "@/lib/utilities";

import type { UsersTranslator } from "../lib/i18n";

export function IdentityCell({
  label,
  secondary,
  href,
}: {
  label: string;
  secondary?: string;
  /** When set, the name is a link to the detail page. */
  href?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <IGRPUserAvatar
        alt={label}
        fallbackContent={getInitials(label)}
        className="size-10"
        fallbackClass="text-base bg-primary text-primary-foreground"
      />
      <div>
        <div className="text-sm leading-none">
          {href ? (
            <Link
              href={href as Route}
              className="rounded-sm font-medium text-link underline-offset-4 hover:underline focus-visible:focus-ring"
            >
              {label}
            </Link>
          ) : (
            label
          )}
        </div>
        {secondary && (
          <span className="text-muted-foreground text-xs">{secondary}</span>
        )}
      </div>
    </div>
  );
}

export const sortableHeader =
  <T extends RowData>(title: string) =>
  ({ column }: { column: Column<T, unknown> }) => (
    <IGRPDataTableHeaderSortToggle column={column} title={title} />
  );

export function statusColumn<T extends RowData>(
  t: UsersTranslator,
  getBadge: (status: string) => {
    status: IGRPStatus;
    label: string;
  },
): ColumnDef<T> {
  return {
    header: () => (
      <IGRPDataTableHeaderDefault
        title={t("columns.status")}
        className="text-center"
      />
    ),
    accessorKey: "status",
    cell: ({ row }: { row: Row<T> }) => {
      const { status, label } = getBadge(String(row.getValue("status") ?? ""));
      return (
        <div className="text-center">
          <IGRPStatusBadge status={status} label={label} />
        </div>
      );
    },
    filterFn: IGRPDataTableFacetedFilterFn,
    size: 100,
    meta: { mobileStatus: true },
  } as ColumnDef<T>;
}

export function actionsColumn<T extends RowData>(
  t: UsersTranslator,
  renderCell: (row: Row<T>) => ReactNode,
): ColumnDef<T> {
  return {
    id: "actions",
    header: () => <span className="sr-only">{t("columns.actions")}</span>,
    cell: ({ row }: { row: Row<T> }) => renderCell(row),
    size: 30,
    enableHiding: false,
    // The DS phone card puts the row actions in its corner, not as a field.
    meta: { isActionsColumn: true },
  } as ColumnDef<T>;
}
