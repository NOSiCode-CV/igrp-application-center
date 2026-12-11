"use client";

import {
  type ColumnDef,
  IGRPRowActions,
  type Row,
} from "@igrp/igrp-framework-react-design-system";
import type { IGRPUserDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { entityStatus } from "@/lib/utilities";

import {
  type StatusTranslator,
  type UsersTranslator,
  userStatusLabel,
} from "../lib/i18n";
import {
  actionsColumn,
  IdentityCell,
  sortableHeader,
  statusColumn,
} from "./columns-shared";

function ActiveRowActionsCell({
  row,
  onStatusClick,
  isSelf,
}: {
  row: Row<IGRPUserDTO>;
  onStatusClick: (user: IGRPUserDTO, newStatus: "ACTIVE" | "INACTIVE") => void;
  isSelf: boolean;
}) {
  const t = useTranslations("users.columns");
  const isActive = String(row.getValue("status")) === "ACTIVE";

  return (
    <IGRPRowActions
      itemLabel={row.original.name || row.original.email}
      actions={[
        {
          id: "manage",
          label: t("manage"),
          iconName: "UserCog",
          href: `/settings/users/${row.original.id}`,
        },
        {
          id: "toggle-status",
          label: isActive ? t("deactivate") : t("activate"),
          iconName: isActive ? "CircleOff" : "CircleCheck",
          tone: isActive ? "destructive" : "default",
          hidden: isSelf,
          onSelect: () =>
            onStatusClick(row.original, isActive ? "INACTIVE" : "ACTIVE"),
        },
      ]}
    />
  );
}

export function getTableColumns(
  t: UsersTranslator,
  tStatus: StatusTranslator,
  onStatusClick: (user: IGRPUserDTO, newStatus: "ACTIVE" | "INACTIVE") => void,
  options?: { currentUserId?: string },
): ColumnDef<IGRPUserDTO>[] {
  const currentUserId = options?.currentUserId;
  return [
    {
      header: sortableHeader<IGRPUserDTO>(t("columns.name")),
      accessorKey: "name",
      filterFn: (row, _columnId, value: string) => {
        const search = value.toLowerCase();
        const name = String(row.original.name ?? "").toLowerCase();
        const email = String(row.original.email ?? "").toLowerCase();
        return name.includes(search) || email.includes(search);
      },
      cell: ({ row }) => {
        const email = String(row.original.email ?? "");
        const nameValue = row.original.name;
        const name =
          nameValue && String(nameValue) !== "null" ? String(nameValue) : email;
        return (
          <IdentityCell
            label={name || email}
            secondary={email}
            href={`/settings/users/${row.original.id}`}
          />
        );
      },
    },
    {
      header: sortableHeader<IGRPUserDTO>(t("columns.email")),
      accessorKey: "email",
      cell: ({ row }) => row.getValue("email") || t("notAvailable"),
    },
    statusColumn<IGRPUserDTO>(t, (status) => ({
      status: entityStatus(status),
      label: userStatusLabel(tStatus, status),
    })),
    actionsColumn<IGRPUserDTO>(t, (row) => (
      <ActiveRowActionsCell
        row={row}
        onStatusClick={onStatusClick}
        isSelf={
          currentUserId !== undefined && row.original.id === currentUserId
        }
      />
    )),
  ];
}
