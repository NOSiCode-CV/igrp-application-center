"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { useIGRPFormat } from "@igrp/framework-next/i18n/client";
import {
  IGRPAlertDialog,
  IGRPButton,
  IGRPDataTable,
  type IGRPDataTableClientFilterListProps,
  IGRPEmptyState,
  IGRPFacetFilter,
  IGRPInlineError,
  IGRPListToolbarSearch,
  IGRPLoadingState,
  IGRPPageHeader,
  IGRPTabs,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type {
  IGRPUserDTO,
  InvitationDTO,
} from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { getInvitationColumns } from "@/features/users/components/invitations-columns";
import { UserInviteDialog } from "@/features/users/components/user-invite-dialog";
import { getTableColumns } from "@/features/users/components/users-columns";
import {
  useCancelUserInvitation,
  useGetUserInvitations,
  useUpdateUserStatus,
  useUsers,
} from "@/features/users/use-users";
import { useServerErrorMessage } from "@/i18n/server-error";
import { useStatusOptions } from "@/i18n/status";
import {
  PAGE_HEADER_ACTIONS_CLASS,
  PAGE_HEADER_PROPS,
} from "@/lib/page-header";

interface UserListProps {
  initialUsers: IGRPUserDTO[];
  /** Undefined when the server fetch failed: the client query then retries and shows its error. */
  initialInvitations?: InvitationDTO[];
  currentUserId?: string;
}

const LIST_TABS = ["active", "pending", "canceled"] as const;
type ListTab = (typeof LIST_TABS)[number];

type DialogState =
  | { kind: "none" }
  | { kind: "status"; user: IGRPUserDTO; newStatus: "ACTIVE" | "INACTIVE" }
  | { kind: "cancel"; invitation: InvitationDTO };

export function UserList({
  initialUsers,
  initialInvitations,
  currentUserId,
}: UserListProps) {
  const t = useTranslations("users");
  const serverError = useServerErrorMessage();
  const tStatus = useTranslations("common.status");
  const { formatDate } = useIGRPFormat();
  const statusOptions = useStatusOptions();
  const { igrpToast } = useIGRPToast();
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  // `dialog` keeps its last content while `dialogOpen` is false, so the text
  // does not change during the close animation.
  const [dialog, setDialog] = useState<DialogState>({ kind: "none" });
  const [dialogOpen, setDialogOpen] = useState(false);
  const closeDialog = useCallback(() => setDialogOpen(false), []);

  const statusKey =
    dialog.kind === "status" && dialog.newStatus === "ACTIVE"
      ? "activate"
      : "deactivate";

  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const tab: ListTab = LIST_TABS.includes(requestedTab as ListTab)
    ? (requestedTab as ListTab)
    : "active";

  const updateStatusMutation = useUpdateUserStatus();
  const cancelUserInvitationMutation = useCancelUserInvitation();

  const {
    data: users = initialUsers,
    error,
    refetch,
  } = useUsers(undefined, {
    initialData: initialUsers,
  });
  const {
    data: invites,
    isLoading: isLoadingInvites,
    isError: invitesFailed,
    refetch: refetchInvites,
  } = useGetUserInvitations(undefined, { initialData: initialInvitations });

  const { pendingData, canceledData } = useMemo(() => {
    const pending: InvitationDTO[] = [];
    const canceled: InvitationDTO[] = [];
    for (const inv of invites ?? []) {
      if (inv.status === "PENDING") pending.push(inv);
      else if (inv.status === "CANCELED") canceled.push(inv);
    }

    return { pendingData: pending, canceledData: canceled };
  }, [invites]);

  const handleStatusClick = useCallback(
    (user: IGRPUserDTO, newStatus: "ACTIVE" | "INACTIVE") => {
      setDialog({ kind: "status", user, newStatus });
      setDialogOpen(true);
    },
    [],
  );

  const handleCancelClick = useCallback((invitation: InvitationDTO) => {
    setDialog({ kind: "cancel", invitation });
    setDialogOpen(true);
  }, []);

  const activeColumns = useMemo(
    () => getTableColumns(t, tStatus, handleStatusClick, { currentUserId }),
    [t, tStatus, handleStatusClick, currentUserId],
  );
  const inviteColumns = useMemo(
    () => getInvitationColumns(t, formatDate, handleCancelClick),
    [t, formatDate, handleCancelClick],
  );

  const activeFilters: IGRPDataTableClientFilterListProps<IGRPUserDTO>[] =
    useMemo(
      () => [
        {
          columnId: "name",
          component: ({ column }) => (
            <IGRPListToolbarSearch
              value={(column.getFilterValue() as string) ?? ""}
              onValueChange={(next) => column.setFilterValue(next || undefined)}
              placeholder={t("list.filters.searchByNameOrEmail")}
            />
          ),
        },
        {
          columnId: "status",
          component: ({ column }) => (
            <IGRPFacetFilter
              label={t("list.filters.status")}
              options={statusOptions.map((o) => ({
                ...o,
                count: column.getFacetedUniqueValues().get(o.value),
              }))}
              value={(column.getFilterValue() as string[] | undefined) ?? []}
              onValueChange={(next) =>
                column.setFilterValue(next.length ? next : undefined)
              }
            />
          ),
        },
      ],
      [t, statusOptions],
    );

  const inviteFilters: IGRPDataTableClientFilterListProps<InvitationDTO>[] =
    useMemo(
      () => [
        {
          columnId: "identifierValue",
          component: ({ column }) => (
            <IGRPListToolbarSearch
              value={(column.getFilterValue() as string) ?? ""}
              onValueChange={(next) => column.setFilterValue(next || undefined)}
              placeholder={t("list.filters.searchByEmailPlaceholder")}
            />
          ),
        },
      ],
      [t],
    );

  // Throws on failure so IGRPAlertDialog stays open with its error (R20).
  const handleConfirmStatusChange = async () => {
    if (dialog.kind !== "status") return;
    const toastId = `users.status-${dialog.user.id}`;
    try {
      const res = await updateStatusMutation.mutateAsync({
        id: dialog.user.id,
        value: dialog.newStatus,
      });
      if (!res.success) throw new Error(res.error);
    } catch (err) {
      igrpToast({
        id: toastId,
        type: "error",
        title: t("list.toasts.statusChangeFailed"),
        description: serverError((err as Error).message),
      });
      throw err;
    }
    igrpToast({
      id: toastId,
      type: "success",
      title: t("list.toasts.statusChanged"),
      duration: 6000,
    });
  };

  const handleConfirmCancel = async () => {
    if (dialog.kind !== "cancel") return;
    try {
      const res = await cancelUserInvitationMutation.mutateAsync(
        dialog.invitation.id,
      );
      if (!res.success) throw new Error(res.error);
    } catch (err) {
      igrpToast({
        id: "users.invitation-cancel",
        type: "error",
        title: t("list.toasts.invitationCancelFailed"),
        description: serverError((err as Error).message),
      });
      throw err;
    }
    igrpToast({
      id: "users.invitation-cancel",
      type: "success",
      title: t("list.toasts.invitationCanceled"),
      duration: 6000,
    });
  };

  const invitationsTable = (data: InvitationDTO[], emptyTitle: string) =>
    isLoadingInvites ? (
      <IGRPLoadingState label={t("list.loadingInvitations")} showLabel />
    ) : invitesFailed && !invites ? (
      <IGRPInlineError
        message={t("list.invitationsLoadError")}
        onRetry={() => refetchInvites()}
      />
    ) : data.length === 0 ? (
      <IGRPEmptyState kind="no-data" title={emptyTitle} />
    ) : (
      <IGRPDataTable<InvitationDTO, unknown>
        showFilter
        showPagination
        mobile="cards"
        getRowLabel={(i) =>
          t("invitations.rowLabel", { email: i.identifierValue })
        }
        rowTitle={(i) => i.identifierValue}
        columns={inviteColumns}
        data={data}
        clientFilters={inviteFilters}
        tableHeaderClassName="bg-muted"
        notFoundLabel={t("list.invitationsNoMatches")}
      />
    );

  return (
    <div className="flex flex-col gap-6">
      <IGRPPageHeader
        {...PAGE_HEADER_PROPS}
        title={t("list.title")}
        description={t("list.description")}
        showBackButton
        urlBackButton="/settings"
      >
        <div className={PAGE_HEADER_ACTIONS_CLASS}>
          <IGRPButton
            showIcon
            iconName="UserRoundPlus"
            onClick={() => setInviteDialogOpen(true)}
          >
            {t("list.inviteUser")}
          </IGRPButton>
        </div>
      </IGRPPageHeader>

      {error && (
        <IGRPInlineError
          message={t("list.staleWarning")}
          onRetry={() => refetch()}
          retryLabel={t("list.refresh")}
        />
      )}

      <IGRPTabs
        as="nav"
        aria-label={t("list.tabs.label")}
        value={tab}
        items={[
          {
            value: "active",
            href: "?tab=active",
            label: t("list.tabs.active"),
            badge: users.length,
            content:
              users.length === 0 ? (
                <IGRPEmptyState
                  kind="first-time"
                  title={t("list.emptyTitle")}
                  description={t("list.emptyDescription")}
                  action={
                    <IGRPButton
                      showIcon
                      iconName="UserRoundPlus"
                      onClick={() => setInviteDialogOpen(true)}
                    >
                      {t("list.inviteUser")}
                    </IGRPButton>
                  }
                />
              ) : (
                <IGRPDataTable<IGRPUserDTO, unknown>
                  showFilter
                  showPagination
                  mobile="cards"
                  getRowLabel={(u) => u.name || u.email}
                  rowTitle={(u) => u.name || u.email}
                  columns={activeColumns}
                  data={users}
                  clientFilters={activeFilters}
                  tableHeaderClassName="bg-muted"
                  notFoundLabel={t("list.noMatches")}
                />
              ),
          },
          {
            value: "pending",
            href: "?tab=pending",
            label: t("list.tabs.pending"),
            badge: pendingData.length,
            content: invitationsTable(pendingData, t("list.pendingEmpty")),
          },
          {
            value: "canceled",
            href: "?tab=canceled",
            label: t("list.tabs.canceled"),
            content: invitationsTable(canceledData, t("list.canceledEmpty")),
          },
        ]}
      />

      <UserInviteDialog
        open={inviteDialogOpen}
        onOpenChange={setInviteDialogOpen}
      />

      <IGRPAlertDialog
        open={dialogOpen && dialog.kind === "status"}
        onOpenChange={(open) => !open && closeDialog()}
        title={
          dialog.kind === "status"
            ? t(`statusDialog.${statusKey}.title`, {
                name: dialog.user.name || dialog.user.email,
              })
            : undefined
        }
        description={
          dialog.kind === "status"
            ? t(`statusDialog.${statusKey}.description`)
            : null
        }
        onAction={handleConfirmStatusChange}
        actionLabel={t(`statusDialog.${statusKey}.action`)}
        iconName={statusKey === "deactivate" ? "Lock" : "CircleCheck"}
        variant={statusKey === "deactivate" ? "destructive" : "primary"}
      />

      <IGRPAlertDialog
        open={dialogOpen && dialog.kind === "cancel"}
        onOpenChange={(open) => !open && closeDialog()}
        title={t("invitations.cancelDialog.title")}
        description={
          dialog.kind === "cancel"
            ? t("invitations.cancelDialog.description", {
                identifier: dialog.invitation.identifierValue,
              })
            : null
        }
        onAction={handleConfirmCancel}
        actionLabel={t("invitations.cancelDialog.action")}
        cancelLabel={t("invitations.cancelDialog.keep")}
        iconName="Trash"
        variant="destructive"
      />
    </div>
  );
}
