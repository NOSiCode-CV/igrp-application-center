"use client";

import {
  IGRPAuthCardLayout,
  IGRPButton,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { useInviteChrome } from "./use-invite-chrome";

export type InviteErrorKind = "invalid" | "mismatch" | "expired";
interface InviteErrorStateProps {
  kind: InviteErrorKind;
  signedInEmail?: string;
  onBackHome: () => void;
  onSignOut?: () => void;
}

export function InviteErrorState({
  kind,
  signedInEmail,
  onBackHome,
  onSignOut,
}: InviteErrorStateProps) {
  const t = useTranslations("users.invite.accept");
  const tc = useTranslations("common.actions");
  const chrome = useInviteChrome();

  const description =
    kind === "mismatch" && !signedInEmail
      ? t("errorStates.mismatch.descriptionNoEmail")
      : t.rich(`errorStates.${kind}.description`, {
          email: signedInEmail ?? "",
          strong: (c) => <strong>{c}</strong>,
        });

  return (
    <IGRPAuthCardLayout
      {...chrome}
      title={t(`errorStates.${kind}.title`)}
      description={description}
      footer={
        <>
          <IGRPButton
            variant={kind === "mismatch" ? "ghost" : "default"}
            onClick={onBackHome}
          >
            {tc("backHome")}
          </IGRPButton>
          {kind === "mismatch" && onSignOut ? (
            <IGRPButton onClick={onSignOut}>
              {t("useAnotherAccount")}
            </IGRPButton>
          ) : null}
        </>
      }
    >
      {null}
    </IGRPAuthCardLayout>
  );
}
