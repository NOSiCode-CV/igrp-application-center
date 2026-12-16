"use client";

import {
  type ColumnDef,
  IGRPDataTableHeaderDefault,
  IGRPStatusBadge,
} from "@igrp/igrp-framework-react-design-system";
import type { AccessReportRowDTO } from "@igrp/platform-access-management-client-ts";

import { auditActionLabel } from "../lib/audit-labels";
import { type AuditTranslator, statusDisplay } from "../lib/i18n";
import { DEFAULT_SORT, type ReportSort } from "../lib/report-query";
import { AuditDateTime } from "./audit-date-time";
import { SortableHeader } from "./sortable-header";

const text = (value?: string | null) => value || "—";

/* Built per sort state and memoized by the caller: IGRPDataTable needs a
   referentially stable column array between renders. Sorting is server-side
   (see SortableHeader), so the table's own sorting stays off. */
export function accessColumns(
  t: AuditTranslator,
  sort: ReportSort | undefined,
  onSort: (field: string) => void,
  showModule = true,
): ColumnDef<AccessReportRowDTO>[] {
  const sortable = (title: string, field: string) => () => (
    <SortableHeader
      title={title}
      field={field}
      sort={sort ?? DEFAULT_SORT}
      onSort={onSort}
    />
  );

  // Board T18 order: Data, Ação, Utilizador, Entidade, Resultado; held roles and IP stay last.
  return [
    {
      accessorKey: "timestamp",
      header: sortable(t("fields.timestamp"), "timestamp"),
      cell: ({ row }) => (
        <span className="whitespace-nowrap tabular-nums">
          <AuditDateTime value={row.original.timestamp} />
        </span>
      ),
    },
    {
      accessorKey: "action",
      header: sortable(t("fields.action"), "action"),
      cell: ({ row }) => {
        const action = row.original.action;
        if (!action) return text(action);
        const { label, known } = auditActionLabel(t, action);
        return known ? label : <span className="font-mono">{label}</span>;
      },
    },
    {
      accessorKey: "username",
      header: sortable(t("fields.username"), "username"),
      cell: ({ row }) =>
        /^(anonymousUser|ANONYMOUS)$/i.test(row.original.username ?? "")
          ? t("fields.anonymous")
          : text(row.original.username),
    },
    ...(showModule
      ? [
          {
            accessorKey: "module",
            header: () => (
              <IGRPDataTableHeaderDefault title={t("fields.module")} />
            ),
            cell: ({ row }: { row: { original: AccessReportRowDTO } }) =>
              text(row.original.module),
          } satisfies ColumnDef<AccessReportRowDTO>,
        ]
      : []),
    {
      accessorKey: "status",
      header: sortable(t("fields.status"), "status"),
      cell: ({ row }) => {
        const display = statusDisplay(t, row.original.status);
        return display ? (
          <IGRPStatusBadge status={display.status} label={display.label} />
        ) : (
          <span className="text-muted-foreground">—</span>
        );
      },
    },
    {
      /* Today the backend stores EVERY Role the user held, comma-joined — not
         the Active Role (AUDIT_BACKEND_RESPONSES §4). Label the data as it is;
         rename to "Perfil" when the backend writes the Active Role. */
      accessorKey: "role",
      header: sortable(t("fields.heldRoles"), "role"),
      cell: ({ row }) => (
        <span className="break-words">{text(row.original.role)}</span>
      ),
    },
    {
      accessorKey: "ipAddress",
      header: sortable(t("fields.ip"), "ipAddress"),
      cell: ({ row }) => (
        <span className="tabular-nums">{text(row.original.ipAddress)}</span>
      ),
    },
  ];
}
