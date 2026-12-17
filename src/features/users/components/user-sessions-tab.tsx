"use client";

import { useState } from "react";

import { useIGRPFormat } from "@igrp/framework-next/i18n/client";
import {
  IGRPAlertDialog,
  IGRPButton,
  IGRPEmptyState,
  IGRPInlineError,
  IGRPLoadingState,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { useServerErrorMessage } from "@/i18n/server-error";
import { HttpStatusError } from "@/lib/errors";
import { DATE_TIME_WITH_SECONDS } from "@/lib/utilities";

import { useKillUserSession, useUserSession } from "../use-users";

interface UserSessionsTabProps {
  username: string;
  /** Name (else email) shown in the dialog title. */
  userName: string;
}

export function UserSessionsTab({ username, userName }: UserSessionsTabProps) {
  const { data: session, isLoading, error, refetch } = useUserSession(username);
  const killMutation = useKillUserSession();

  const { igrpToast } = useIGRPToast();
  const serverError = useServerErrorMessage();
  const t = useTranslations("users.sessions");

  const { formatDateTime } = useIGRPFormat();

  const [killDialogOpen, setKillDialogOpen] = useState(false);

  if (!username) {
    return (
      <p className="p-4 text-sm text-muted-foreground">{t("noExternalId")}</p>
    );
  }

  if (isLoading) {
    return <IGRPLoadingState label={t("loading")} showLabel />;
  }

  // A 404 means the user has no session: that is the empty state, not an error.
  if (error && !(error instanceof HttpStatusError && error.status === 404)) {
    return (
      <IGRPInlineError message={t("loadError")} onRetry={() => refetch()} />
    );
  }

  if (!session) {
    return (
      <IGRPEmptyState
        kind="no-data"
        title={t("empty")}
        description={t("emptyDescription")}
      />
    );
  }

  // Throws on failure so the dialog stays open (R20).
  const handleKill = async ({ reason }: { reason?: string }) => {
    const result = await killMutation.mutateAsync({
      sessionId: session.sessionId,
      reason: reason ?? "",
      userExternalId: username,
    });
    if (!result.success) {
      igrpToast({
        id: "users.session-kill",
        type: "error",
        title: t("toasts.killFailed"),
        description: serverError(result.error),
      });
      throw new Error(serverError(result.error));
    }
    igrpToast({
      id: "users.session-kill",
      type: "success",
      title: t("toasts.killed"),
      duration: 4000,
    });
  };

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">{t("title")}</h3>
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
        <span className="text-muted-foreground">{t("fields.sessionId")}</span>
        <span className="font-mono">{session.sessionId.slice(0, 8)}…</span>

        <span className="text-muted-foreground">{t("fields.startedAt")}</span>
        <span>
          {session.startedAt
            ? formatDateTime(session.startedAt, DATE_TIME_WITH_SECONDS)
            : "—"}
        </span>

        <span className="text-muted-foreground">{t("fields.lastSeenAt")}</span>
        <span>
          {session.lastSeenAt
            ? formatDateTime(session.lastSeenAt, DATE_TIME_WITH_SECONDS)
            : "—"}
        </span>

        <span className="text-muted-foreground">{t("fields.ip")}</span>
        <span>{session.clientIp ?? "—"}</span>
      </div>

      <div className="flex justify-end">
        <IGRPButton
          size="sm"
          variant="destructive"
          onClick={() => setKillDialogOpen(true)}
        >
          {t("kill")}
        </IGRPButton>
      </div>

      <IGRPAlertDialog
        open={killDialogOpen}
        onOpenChange={setKillDialogOpen}
        variant="destructive"
        title={t("killDialog.title", { user: userName })}
        description={t("killDialog.description")}
        reason="required"
        actionLabel={t("kill")}
        onAction={handleKill}
      >
        <p className="text-muted-foreground text-sm">
          {t("killDialog.reasonHelp")}
        </p>
      </IGRPAlertDialog>
    </div>
  );
}
