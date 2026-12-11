"use client";

import { useRouter } from "next/navigation";

import {
  Button,
  IGRPAuthCardLayout,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { useInviteChrome } from "./use-invite-chrome";

export function InvitePendingState({ email }: { email?: string }) {
  const router = useRouter();
  const t = useTranslations("users.invite.accept.pendingState");

  return (
    <IGRPAuthCardLayout
      {...useInviteChrome()}
      title={t("title")}
      description={t("description")}
      footer={
        <Button variant="ghost" onClick={() => router.push("/logout")}>
          {t("signOut")}
        </Button>
      }
    >
      <div className="flex flex-col gap-3 text-sm text-muted-foreground">
        {email ? (
          <p>
            {t.rich("signedInAs", {
              email,
              strong: (c) => <strong>{c}</strong>,
            })}
          </p>
        ) : null}
        <p>{t("spamHint")}</p>
      </div>
    </IGRPAuthCardLayout>
  );
}
