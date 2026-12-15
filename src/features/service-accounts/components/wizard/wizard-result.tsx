"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";

import {
  Alert,
  AlertDescription,
  Button,
  IGRPIcon,
  useIGRPLeaveGuard,
} from "@igrp/igrp-framework-react-design-system";
import type { OAuthClientDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { SensitiveValueDisclosure } from "@/components/sensitive-value-disclosure";
import { ROUTES } from "@/lib/constants";

export type WizardOutcome =
  | {
      kind: "created";
      client: OAuthClientDTO;
      accountId: string;
      accountName: string;
      roleCount: number;
      /** A client registered by this wizard: its secret exists only here (spec §5.4). */
      newClient: boolean;
    }
  | { kind: "accountFailed"; client: OAuthClientDTO; error: string };

const mono = (chunks: ReactNode) => (
  <span className="font-mono text-foreground">{chunks}</span>
);

/**
 * The end of the wizard (board T17 «Fim do assistente»). A new client first
 * shows its one-time secret with «Já guardei o segredo» (board M15); a partial
 * failure still discloses it, then offers the retry.
 */
export function WizardResult({
  outcome,
  onRetry,
  isRetrying,
  onDone,
}: {
  outcome: WizardOutcome;
  onRetry: () => void;
  isRetrying: boolean;
  onDone: (accountId: string) => void;
}) {
  const t = useTranslations("serviceAccounts");
  const tClient = useTranslations("oauthClients");
  const [confirmed, setConfirmed] = useState(false);
  const secret = outcome.client.clientSecret;
  const showSecret = !!secret && !confirmed;
  const titleRef = useRef<HTMLHeadingElement>(null);
  // Each phase (secret, then done) moves focus to its own title.
  // biome-ignore lint/correctness/useExhaustiveDependencies: refocus when the phase changes.
  useEffect(() => titleRef.current?.focus(), [showSecret]);
  // shortcut: reads DS-private __igrpLeaveGuard and waits for the old guard's back(); remove when useIGRPLeaveGuard handles a guard armed during another's teardown.
  // The wizard's guard disarms when the result appears and undoes its history
  // trap with an async back(). A guard armed before that popstate would read
  // it as the user pressing Back, so arm only after it.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!window.history.state?.__igrpLeaveGuard) {
      setSettled(true);
      return;
    }
    const arm = () => setSettled(true);
    window.addEventListener("popstate", arm, { once: true });
    return () => window.removeEventListener("popstate", arm);
  }, []);
  // In-app links, Back and unload would lose the one-time secret.
  const { dialog } = useIGRPLeaveGuard(settled && showSecret, {
    description: tClient("create.secretLeave", {
      name: outcome.client.clientName || outcome.client.clientId,
    }),
  });

  const title = (text: string) => (
    <h2
      ref={titleRef}
      tabIndex={-1}
      className="text-lg font-semibold outline-none"
    >
      {text}
    </h2>
  );

  const secretBlock = secret ? (
    <>
      <div
        role="note"
        className="flex gap-3 rounded-lg bg-warning-subtle p-3.5 text-warning-subtle-foreground"
      >
        <IGRPIcon
          iconName="TriangleAlert"
          className="mt-0.5 size-4.5 shrink-0"
          aria-hidden="true"
        />
        <div className="flex flex-col gap-0.5">
          <strong className="font-semibold">
            {tClient("secret.warningTitle")}
          </strong>
          <span className="text-sm">{tClient("secret.warningBody")}</span>
        </div>
      </div>
      <SensitiveValueDisclosure
        label={tClient("secret.label")}
        value={secret}
      />
    </>
  ) : null;

  if (outcome.kind === "accountFailed") {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          {title(t("result.clientRegisteredTitle"))}
          <p className="text-sm text-muted-foreground">
            {t.rich("result.registered", {
              clientId: outcome.client.clientId,
              mono,
            })}
          </p>
        </div>
        {secretBlock}
        <Alert variant="destructive">
          <AlertDescription>
            {t("result.accountFailed", { error: outcome.error })}
          </AlertDescription>
        </Alert>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {tClient("create.rotateHint")}
          </p>
          <Button onClick={onRetry} disabled={isRetrying}>
            {isRetrying ? t("shared.creating") : t("result.retry")}
          </Button>
        </div>
        {dialog}
      </div>
    );
  }

  if (showSecret) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          {title(tClient("secret.title"))}
          <p className="text-sm text-muted-foreground">
            {tClient("secret.description")}
          </p>
        </div>
        {secretBlock}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {tClient("create.rotateHint")}
          </p>
          <Button type="button" onClick={() => setConfirmed(true)}>
            {tClient("secret.saved")}
          </Button>
        </div>
        {dialog}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        {title(t("wizard.createdTitle"))}
        <p className="text-sm text-muted-foreground">
          {t.rich("result.ready", {
            name: outcome.accountName,
            clientId: outcome.client.clientId,
            count: outcome.roleCount,
            mono,
          })}
        </p>
      </div>
      {outcome.newClient && !secret ? (
        <Alert variant="destructive">
          <AlertDescription>{t("result.missingSecret")}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button asChild variant="outline">
          <Link href={`${ROUTES.OAUTH_CLIENTS}/${outcome.client.id}`}>
            {t("result.viewClient")}
          </Link>
        </Button>
        <Button type="button" onClick={() => onDone(outcome.accountId)}>
          {t("result.finish")}
        </Button>
      </div>
      {dialog}
    </div>
  );
}
