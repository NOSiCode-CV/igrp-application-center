"use client";

import {
  IGRPAuthCardLayout,
  IGRPLoadingState,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { useInviteChrome } from "./use-invite-chrome";

/** Shown while `useSearchParams` resolves, so the page is never blank. */
export function InviteSuspenseFallback() {
  const t = useTranslations("users.invite.accept");
  const chrome = useInviteChrome();
  const label = t("loading.validatingInvite");
  return (
    <IGRPAuthCardLayout {...chrome} title={label}>
      <IGRPLoadingState label={label} />
    </IGRPAuthCardLayout>
  );
}
