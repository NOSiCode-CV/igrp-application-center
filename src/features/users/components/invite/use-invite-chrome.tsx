"use client";

import { createContext, use } from "react";

import { IGRPTemplateModeSwitcher } from "@igrp/framework-next-ui";
import type { IGRPAuthCardLayoutProps } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { InviteBrandLogo } from "@/features/branding/components/invite-brand-logo";
import { SessionLocaleSwitcher } from "@/i18n/session-locale-switcher";

/** True once the flow has moved past its first screen: each new screen focuses its h1. */
export const InviteTitleFocusContext = createContext(false);

/** Brand, preferences bar and title focus shared by every invite screen. */
export function useInviteChrome(): Pick<
  IGRPAuthCardLayoutProps,
  "brand" | "controls" | "autoFocusTitle"
> {
  const t = useTranslations("users.invite");
  const autoFocusTitle = use(InviteTitleFocusContext);
  return {
    autoFocusTitle,
    brand: { name: t("chrome.appName"), logo: <InviteBrandLogo /> },
    // Invite visitors have a session, so the switcher must also refresh its token.
    controls: (
      <>
        <SessionLocaleSwitcher />
        <IGRPTemplateModeSwitcher />
      </>
    ),
  };
}

/** The three accept-flow steps, as the card layout wants them. */
export function useInviteSteps() {
  const t = useTranslations("users.invite.accept.steps");
  return [
    { id: "email", title: t("email.label") },
    { id: "code", title: t("code.label") },
    { id: "accept", title: t("accept.label") },
  ];
}
