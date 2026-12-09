"use client";

import { useState } from "react";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  IGRPAuthCardLayout,
  IGRPIcon,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { useInviteChrome, useInviteSteps } from "./use-invite-chrome";

interface CodeDescriptionLike {
  code?: string;
  description?: string;
}

export interface InvitationLike {
  email: string;
  invitedBy?: string;
  department?: CodeDescriptionLike[] | CodeDescriptionLike | null;
  roles?: CodeDescriptionLike[] | null;
}

interface InviteResponseStepProps {
  invitation: InvitationLike;
  isSubmitting: boolean;
  onAccept: () => void;
  onReject: () => void;
}

function toArray(
  value: CodeDescriptionLike[] | CodeDescriptionLike | null | undefined,
): CodeDescriptionLike[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

export function toInvitationLike(dto: unknown): InvitationLike {
  const record = (dto ?? {}) as Record<string, unknown>;
  // The API InvitationDTO carries the address in identifierValue.
  const email = record.identifierValue ?? record.email;
  return {
    email: typeof email === "string" ? email : "",
    invitedBy:
      typeof record.invitedBy === "string" ? record.invitedBy : undefined,
    department: record.department as InvitationLike["department"],
    roles: record.roles as InvitationLike["roles"],
  };
}

export function InviteResponseStep({
  invitation,
  isSubmitting,
  onAccept,
  onReject,
}: InviteResponseStepProps) {
  const t = useTranslations("users.invite.accept.responseStep");
  const tc = useTranslations("common.actions");
  const chrome = useInviteChrome();
  const steps = useInviteSteps();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const departments = toArray(invitation.department);
  const roles = invitation.roles ?? [];

  return (
    <>
      <IGRPAuthCardLayout
        {...chrome}
        title={t("title")}
        description={t("description")}
        steps={steps}
        current="accept"
        footer={
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(true)}
              disabled={isSubmitting}
            >
              {t("reject")}
            </Button>
            <Button onClick={onAccept} disabled={isSubmitting}>
              {isSubmitting ? (
                <IGRPIcon
                  iconName="LoaderCircle"
                  data-icon="inline-start"
                  className="animate-spin"
                />
              ) : null}
              {isSubmitting ? t("processing") : t("accept")}
            </Button>
          </div>
        }
      >
        <dl className="flex flex-col gap-4 text-sm">
          <InvitationRow label={t("email")}>
            <span className="font-medium text-foreground">
              {invitation.email}
            </span>
          </InvitationRow>
          {departments.length > 0 ? (
            <InvitationRow label={t("department")}>
              {departments.map((d) => d.description || d.code).join(", ")}
            </InvitationRow>
          ) : null}
          {roles.length > 0 ? (
            <InvitationRow label={t("roles")}>
              <div className="flex flex-wrap gap-1.5">
                {roles.map((role) => (
                  <Badge
                    key={role.code ?? role.description}
                    variant="secondary"
                  >
                    {role.description || role.code}
                  </Badge>
                ))}
              </div>
            </InvitationRow>
          ) : null}
          {invitation.invitedBy ? (
            <InvitationRow label={t("invitedBy")}>
              {invitation.invitedBy}
            </InvitationRow>
          ) : null}
        </dl>
      </IGRPAuthCardLayout>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("rejectConfirm.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("rejectConfirm.description")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={isSubmitting}
            >
              {tc("cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setConfirmOpen(false);
                onReject();
              }}
              disabled={isSubmitting}
            >
              {t("rejectConfirm.confirm")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function InvitationRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
