"use client";

import { IGRPTemplateModeSwitcher } from "@igrp/framework-next-ui";
import type { IGRPAuthCardLayoutProps } from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { InviteBrandLogo } from "@/features/branding/components/invite-brand-logo";
import { SessionLocaleSwitcher } from "@/i18n/session-locale-switcher";

/** Brand and preferences bar shared by every invite screen. */
export function useInviteChrome(): Pick<
  IGRPAuthCardLayoutProps,
  "brand" | "controls"
> {
  const t = useTranslations("users.invite");
  return {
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
