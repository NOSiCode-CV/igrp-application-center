"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";

import {
  Button,
  IGRPDetailPage,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { ActiveBadge } from "@/features/oauth-clients/components/oauth-client-badges";
import { ROUTES } from "@/lib/constants";
import { HttpStatusError } from "@/lib/errors";

import { useAccountBusy, useServiceAccount } from "../use-service-accounts";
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

  return (
    <IGRPDetailPage
      back={{ href: ROUTES.SERVICE_ACCOUNTS, label: t("detail.back") }}
      entity={{
        title: account.name,
        status: (
          <>
            <ActiveBadge active={account.active} feminine />
            <span className="text-sm text-muted-foreground">
              {t("shared.application")}{" "}
              <span className="font-mono text-foreground">
                {account.applicationCode ?? t("shared.noApplication")}
              </span>
            </span>
          </>
        ),
        identifier: {
          label: t("shared.clientId"),
          value: account.clientId,
          copyable: true,
        },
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

      <section aria-labelledby="danger-zone" className="flex flex-col gap-3">
        <h3
          id="danger-zone"
          className="text-base font-semibold text-destructive"
        >
          {t("detail.dangerZone")}
        </h3>
        <div className="flex flex-col divide-y divide-destructive/20 rounded-xl border border-destructive/30 bg-card">
          <div className="flex items-center gap-6 p-5">
            <div className="flex flex-1 flex-col gap-1">
              <span className="font-medium">
                {account.active
                  ? t("detail.deactivateTitle")
                  : t("detail.activateTitle")}
              </span>
              <span className="text-sm text-muted-foreground">
                {account.active
                  ? t("detail.deactivateDescription", {
                      clientId: account.clientId,
                    })
                  : t("detail.activateDescription", {
                      clientId: account.clientId,
                    })}
              </span>
            </div>
            <Button
              variant={account.active ? "outline" : "default"}
              className={account.active ? "text-destructive" : undefined}
              disabled={busy}
              onClick={() => setDialog("activation")}
            >
              {account.active ? t("shared.deactivate") : t("shared.activate")}
            </Button>
          </div>
          <div className="flex items-center gap-6 p-5">
            <div className="flex flex-1 flex-col gap-1">
              <span className="font-medium">{t("detail.deleteTitle")}</span>
              <span className="text-sm text-muted-foreground">
                {t("detail.deleteDescription")}
              </span>
            </div>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => setDialog("delete")}
            >
              {t("shared.delete")}
            </Button>
          </div>
        </div>
      </section>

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
  );
}
