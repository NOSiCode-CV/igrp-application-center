"use client";

import {
  Button,
  IGRPAuthCardLayout,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { useInviteChrome } from "./use-invite-chrome";

interface InviteRejectedStepProps {
  onBackHome: () => void;
  /** The department the refused invitation was for, by name. */
  department?: string;
}

export function InviteRejectedStep({
  onBackHome,
  department,
}: InviteRejectedStepProps) {
  const t = useTranslations("users.invite.accept.rejectedStep");
  const tc = useTranslations("common.actions");
  const chrome = useInviteChrome();
  return (
    <IGRPAuthCardLayout
      {...chrome}
      title={t("title")}
      footer={
        <Button variant="outline" onClick={onBackHome}>
          {tc("backHome")}
        </Button>
      }
    >
      <p role="status" className="text-sm text-muted-foreground">
        {department ? t("descriptionNamed", { department }) : t("description")}
      </p>
    </IGRPAuthCardLayout>
  );
}
