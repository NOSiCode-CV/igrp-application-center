"use client";

import {
  type ColumnDef,
  IGRPDataTableHeaderDefault,
  IGRPRowActions,
  type Row,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type { InvitationDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { useResendUserInvitation } from "@/features/users/use-users";
import { inviteStatus } from "@/lib/utilities";

import { inviteStatusLabel, type UsersTranslator } from "../lib/i18n";
import { actionsColumn, sortableHeader, statusColumn } from "./columns-shared";

const isTerminalInviteStatus = (s: string) =>
  s === "CANCELED" || s === "REJECTED";

function PendingRowActionsCell({
  row,
  onCancelClick,
}: {
  row: Row<InvitationDTO>;
  onCancelClick: (invitation: InvitationDTO) => void;
}) {
  const t = useTranslations("users.invitations");
  const { igrpToast } = useIGRPToast();
  const resendMutation = useResendUserInvitation();

  const handleCopyUrl = async () => {
    const invitationUrl = row.original.invitationUrl;
    if (invitationUrl) {
      try {
        await navigator.clipboard.writeText(invitationUrl);
      } catch {
        igrpToast({
          id: "invite.copy.failed",
          type: "error",
          title: t("toasts.copyFailed"),
          description: t("toasts.copyFailedDescription"),
        });
        return;
      }
      igrpToast({
        id: "invite.copy",
        type: "success",
        title: t("toasts.urlCopied"),
        duration: 6000,
      });
    } else {
      igrpToast({
        id: "invite.copy.failed",
        type: "error",
        title: t("toasts.urlUnavailable"),
        description: t("toasts.urlUnavailableDescription"),
      });
    }
  };

  const handleResend = () => {
    if (row.original.id) {
      resendMutation.mutate(row.original.id, {
        onSuccess: () => {
          igrpToast({
            id: `users.invitation-resend-${row.original.id}`,
            type: "success",
            title: t("toasts.resent"),
            duration: 6000,
          });
        },
        onError: () => {
          igrpToast({
            id: `users.invitation-resend-${row.original.id}`,
            type: "error",
            title: t("toasts.resendFailed"),
            description: t("toasts.resendFailedDescription"),
          });
        },
      });
    }
  };

  if (isTerminalInviteStatus(String(row.original.status))) return null;

  return (
    <IGRPRowActions
      itemLabel={t("rowLabel", { email: row.original.identifierValue })}
      actions={[
        {
          id: "copy-url",
          label: t("actions.copyUrl"),
          iconName: "Copy",
          onSelect: handleCopyUrl,
        },
        {
          id: "resend",
          label: t("actions.resend"),
          iconName: "Mail",
          onSelect: handleResend,
        },
        {
          id: "cancel",
          label: t("actions.cancel"),
          iconName: "Trash2",
          tone: "destructive",
          onSelect: () => onCancelClick(row.original),
        },
      ]}
    />
  );
}

export function getInvitationColumns(
  t: UsersTranslator,
  formatDate: (value: string) => string,
  onCancelClick: (invitation: InvitationDTO) => void,
): ColumnDef<InvitationDTO>[] {
  return [
    {
      header: sortableHeader<InvitationDTO>(t("columns.email")),
      accessorKey: "identifierValue",
      cell: ({ row }) => row.original.identifierValue,
    },
    {
      id: "department",
      header: () => (
        <IGRPDataTableHeaderDefault title={t("columns.department")} />
      ),
      accessorFn: (r) => r.department?.description ?? "",
      cell: ({ row }) => row.original.department?.description || t("emptyCell"),
    },
    {
      id: "expiry",
      header: () => <IGRPDataTableHeaderDefault title={t("columns.expiry")} />,
      accessorFn: (r) => r.expiry ?? "",
      cell: ({ row }) =>
        row.original.expiry
          ? formatDate(String(row.original.expiry))
          : t("emptyCell"),
    },
    statusColumn<InvitationDTO>(t, (status) => ({
      status: inviteStatus(status),
      label: inviteStatusLabel(t, status),
    })),
    actionsColumn<InvitationDTO>(t, (row) => (
      <PendingRowActionsCell row={row} onCancelClick={onCancelClick} />
    )),
  ];
}
