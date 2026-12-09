"use client";

import {
  type ColumnDef,
  IGRPDataTableHeaderDefault,
  IGRPDataTableHeaderSortToggle,
  IGRPRowActions,
} from "@igrp/igrp-framework-react-design-system";
import type {
  OAuthClientDTO,
  ServiceAccountDTO,
} from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import {
  ApplicationCell,
  ClientIdText,
  IdentityName,
  LinkedIdentity,
} from "@/features/accounts/components/account-cells";
import { ROUTES } from "@/lib/constants";

import {
  getClientKind,
  getDeleteBlockedReason,
  type OAuthClientsTranslator,
} from "../lib/oauth-client-utils";
import { ActiveBadge, ClientKindBadge } from "./oauth-client-badges";

export type ClientRow = OAuthClientDTO & { linkedAccount?: ServiceAccountDTO };

interface RowHandlers {
  onToggleActive: (row: ClientRow) => void;
  onDelete: (row: ClientRow) => void;
  onCopy: (clientId: string) => void;
  /**
   * True while the SA list is loading or failed to load: the link state is
   * unknown, so delete and activation fail safe (a linked pair must use the
   * combined action, which needs the link).
   */
  linkUnknown?: boolean;
}

export function OAuthClientRowActions({
  row,
  onToggleActive,
  onDelete,
  onCopy,
  linkUnknown,
}: { row: ClientRow } & RowHandlers) {
  const t = useTranslations("oauthClients");
  const blocked = linkUnknown && !row.linkedAccount;
  const canDelete = !getDeleteBlockedReason(t, row.linkedAccount, linkUnknown);
  return (
    <IGRPRowActions
      itemLabel={row.clientName || row.clientId}
      actions={[
        {
          id: "view",
          label: t("actions.viewDetails"),
          iconName: "Settings2",
          href: `${ROUTES.OAUTH_CLIENTS}/${row.id}`,
        },
        {
          id: "copy-client-id",
          label: t("actions.copyClientId"),
          iconName: "Copy",
          onSelect: () => onCopy(row.clientId),
        },
        // shortcut: DS IGRPRowActions skips disabled items in arrow-key focus, so keyboard users miss disabledReason; upgrade when the DS item stays focusable with aria-disabled.
        {
          id: "toggle-active",
          label: row.active ? t("actions.deactivate") : t("actions.activate"),
          iconName: row.active ? "CircleOff" : "CircleCheck",
          tone: row.active ? "destructive" : "default",
          disabled: blocked,
          disabledReason: blocked ? t("linkUnknown") : undefined,
          onSelect: () => onToggleActive(row),
        },
        // Only offered when it can succeed: a linked service account (or an
        // unknown link state) leaves nothing to delete from here.
        {
          id: "delete",
          label: t("actions.delete"),
          iconName: "Trash",
          tone: "destructive",
          hidden: !canDelete,
          onSelect: () => onDelete(row),
        },
      ]}
    />
  );
}

export function getOAuthClientColumns({
  t,
  applicationName,
  ...handlers
}: RowHandlers & {
  t: OAuthClientsTranslator;
  /** Application name by code; the cell falls back to the code. */
  applicationName: (code: string) => string | undefined;
}): ColumnDef<ClientRow>[] {
  return [
    {
      id: "client",
      accessorFn: (r) => r.clientName || r.clientId,
      header: ({ column }) => (
        <IGRPDataTableHeaderSortToggle
          title={t("columns.client")}
          column={column}
        />
      ),
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col gap-0.5">
          <IdentityName href={`${ROUTES.OAUTH_CLIENTS}/${row.original.id}`}>
            {row.original.clientName || row.original.clientId}
          </IdentityName>
          <ClientIdText
            clientId={row.original.clientId}
            onCopy={handlers.onCopy}
          />
        </div>
      ),
      size: 300,
    },
    {
      id: "kind",
      accessorFn: (r) => getClientKind(r.grantTypes),
      header: ({ column }) => (
        <IGRPDataTableHeaderSortToggle
          title={t("columns.kind")}
          column={column}
        />
      ),
      cell: ({ row }) => (
        <ClientKindBadge grantTypes={row.original.grantTypes} />
      ),
      size: 140,
    },
    {
      id: "serviceAccount",
      accessorFn: (r) => r.linkedAccount?.name ?? "",
      header: () => (
        <IGRPDataTableHeaderDefault title={t("columns.serviceAccount")} />
      ),
      cell: ({ row }) => {
        const account = row.original.linkedAccount;
        if (account) {
          return (
            <LinkedIdentity
              href={`${ROUTES.SERVICE_ACCOUNTS}/${account.id}`}
              iconName="Bot"
              label={account.name}
            />
          );
        }
        // Only a client_credentials client can back a service account.
        if (getClientKind(row.original.grantTypes) === "web") {
          return <span className="text-muted-foreground">—</span>;
        }
        return (
          <span className="text-muted-foreground">
            {handlers.linkUnknown
              ? t("columns.toVerify")
              : t("columns.noAccount")}
          </span>
        );
      },
      size: 220,
    },
    {
      id: "application",
      accessorFn: (r) => r.applicationCode ?? "",
      header: () => (
        <IGRPDataTableHeaderDefault title={t("columns.application")} />
      ),
      cell: ({ row }) => {
        const code = row.original.applicationCode;
        return (
          <ApplicationCell
            code={code}
            name={code ? applicationName(code) : undefined}
          />
        );
      },
      size: 180,
    },
    {
      id: "status",
      accessorFn: (r) => (r.active ? "ACTIVE" : "INACTIVE"),
      header: ({ column }) => (
        <IGRPDataTableHeaderSortToggle
          title={t("columns.status")}
          column={column}
        />
      ),
      cell: ({ row }) => <ActiveBadge active={row.original.active} />,
      size: 100,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">{t("columns.actions")}</span>,
      cell: ({ row }) => (
        <OAuthClientRowActions row={row.original} {...handlers} />
      ),
      enableSorting: false,
      size: 56,
    },
  ];
}
