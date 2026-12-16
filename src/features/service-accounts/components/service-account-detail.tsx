"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";

import {
  IGRPButton,
  IGRPDetailPage,
  type IGRPRowAction,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { useApplications } from "@/features/applications/use-applications";
import { ActiveBadge } from "@/features/oauth-clients/components/oauth-client-badges";
import { ROUTES } from "@/lib/constants";
import { HttpStatusError } from "@/lib/errors";

import { useAccountBusy, useServiceAccount } from "../use-service-accounts";
import { RolePickerProvider, useOpenRolePicker } from "./role-picker-context";
import { ServiceAccountActivationDialog } from "./service-account-activation-dialog";
import { ServiceAccountClientCard } from "./service-account-client-card";
import { ServiceAccountDeleteDialog } from "./service-account-delete-dialog";
import { ServiceAccountIdentityCard } from "./service-account-identity-card";

export function ServiceAccountDetail({
  id,
  main,
}: {
  id: string;
  /** The access column (Task 7). */
  main?: ReactNode;
}) {
  const t = useTranslations("serviceAccounts");
  const router = useRouter();
  const { data: account, isError, error, refetch } = useServiceAccount(id);
  const busy = useAccountBusy(id);
  const { data: applications = [] } = useApplications();
  const [dialog, setDialog] = useState<"none" | "activation" | "delete">(
    "none",
  );

  if (!account) {
    return (
      <IGRPDetailPage
        back={{ href: ROUTES.SERVICE_ACCOUNTS, label: t("detail.back") }}
        entity={{ title: t("meta.detailFallback") }}
        status={
          !isError
            ? "loading"
            : error instanceof HttpStatusError && error.status === 404
              ? "not-found"
              : "error"
        }
        loadingLabel={t("loading.detail")}
        notFound={{
          title: t("detail.notFoundTitle"),
          description: t("detail.notFoundDescription"),
        }}
        error={{ message: t("detail.loadError"), onRetry: () => refetch() }}
      />
    );
  }

  // Activation and delete sit in the header's ⋯ menu (DS: destructive actions
  // live there), not in a danger zone the board does not have.
  const secondaryActions: IGRPRowAction[] = [
    {
      id: "toggle-active",
      label: account.active ? t("shared.deactivate") : t("shared.activate"),
      iconName: account.active ? "Lock" : "CircleCheck",
      tone: account.active ? "destructive" : "default",
      disabled: busy,
      onSelect: () => setDialog("activation"),
    },
    {
      id: "delete",
      label: t("shared.delete"),
      iconName: "Trash",
      tone: "destructive",
      disabled: busy,
      onSelect: () => setDialog("delete"),
    },
  ];

  return (
    <RolePickerProvider>
      <IGRPDetailPage
        back={{ href: ROUTES.SERVICE_ACCOUNTS, label: t("detail.back") }}
        entity={{
          title: account.name,
          status: (
            <>
              <ActiveBadge active={account.active} feminine />
              {/* The application by name, never its code (R28); none reads «Sem aplicação» (board T17). */}
              <span className="text-sm text-muted-foreground">
                {account.applicationCode ? (
                  <>
                    {t("shared.application")}{" "}
                    <span className="text-foreground">
                      {applications.find(
                        (a) => a.code === account.applicationCode,
                      )?.name ?? account.applicationCode}
                    </span>
                  </>
                ) : (
                  t("shared.noApplication")
                )}
              </span>
            </>
          ),
          identifier: {
            label: t("detail.clientLabel"),
            value: account.clientId,
            copyable: true,
          },
          // Board T17: «Editar perfis» opens M22 (the roles section's picker) directly.
          actions: <EditRolesButton label={t("detail.editRoles")} />,
          secondaryActions,
        }}
        status="ready"
      >
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-6">{main}</div>
          <aside className="flex flex-col gap-6">
            <ServiceAccountClientCard account={account} />
            <ServiceAccountIdentityCard account={account} />
          </aside>
        </div>

        {dialog === "activation" ? (
          <ServiceAccountActivationDialog
            account={account}
            open
            onOpenChange={(o) => !o && setDialog("none")}
          />
        ) : null}
        {dialog === "delete" ? (
          <ServiceAccountDeleteDialog
            account={account}
            open
            onOpenChange={(o) => !o && setDialog("none")}
            onDeleted={() => router.push(ROUTES.SERVICE_ACCOUNTS)}
          />
        ) : null}
      </IGRPDetailPage>
    </RolePickerProvider>
  );
}

function EditRolesButton({ label }: { label: string }) {
  const openPicker = useOpenRolePicker();
  return (
    <IGRPButton type="button" onClick={openPicker}>
      {label}
    </IGRPButton>
  );
}
