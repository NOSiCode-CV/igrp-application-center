import type { IGRPStatus } from "@igrp/igrp-framework-react-design-system";
import {
  AuditStatus,
  SettingsArea,
  SettingsEntityType,
  SettingsOperation,
} from "@igrp/platform-access-management-client-ts";

import type { AuditTranslator } from "./i18n";

/* The API codes of every enum on the audit screen, each mapped to its
   `audit.*` catalog key (and, for a status, its badge color). The labels live
   in the catalogs (see `./i18n`): filters and table cells read the same ones,
   so a value is never named two ways. Filtering always sends the raw enum
   value. */

export type AuditStatusKey =
  | "success"
  | "accessDenied"
  | "unusualIp"
  | "pending"
  | "error";

export const AUDIT_STATUS: Record<
  AuditStatus,
  { key: AuditStatusKey; status: IGRPStatus }
> = {
  [AuditStatus.SUCCESS]: { key: "success", status: "success" },
  [AuditStatus.ACCESS_DENIED]: { key: "accessDenied", status: "error" },
  [AuditStatus.UNUSUAL_IP]: { key: "unusualIp", status: "warning" },
  [AuditStatus.PENDING]: { key: "pending", status: "pending" },
  [AuditStatus.ERROR]: { key: "error", status: "error" },
};

/** The badge tone of an audit status; a code the SDK added since reads inactive. */
export function auditStatus(status: string): IGRPStatus {
  return (
    (AUDIT_STATUS as Record<string, { status: IGRPStatus }>)[status]?.status ??
    "inactive"
  );
}

/* `action` is a free string in the client (no enum): these are the values the
   platform writes today. Anything else is shown raw. */
const AUDIT_EVENT_KEYS = {
  TOKEN_ISSUED: "tokenIssued",
  SESSION_CREATED: "sessionCreated",
  ACCESS_DENIED: "accessDenied",
  SESSION_EXPIRED: "sessionExpired",
  SESSION_TERMINATED: "sessionTerminated",
} as const;

/** An access-report action in the user's language; `known: false` means the label is the raw value. */
export function auditActionLabel(
  t: AuditTranslator,
  action: string,
): { label: string; known: boolean } {
  const key = (AUDIT_EVENT_KEYS as Record<string, string | undefined>)[
    action
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, "_")
  ];
  return key
    ? { label: t(`event.${key}` as "event.tokenIssued"), known: true }
    : { label: action, known: false };
}

/** Statuses the Access Report can return (guide §3.4). */
export const ACCESS_REPORT_STATUSES = [
  AuditStatus.SUCCESS,
  AuditStatus.UNUSUAL_IP,
  AuditStatus.ACCESS_DENIED,
] as const;

export type SettingsAreaKey = "applications" | "users" | "access";

export const SETTINGS_AREA_KEYS: Record<SettingsArea, SettingsAreaKey> = {
  [SettingsArea.APPLICATIONS]: "applications",
  [SettingsArea.USERS]: "users",
  [SettingsArea.ACCESS]: "access",
};

export type SettingsEntityTypeKey =
  | "application"
  | "user"
  | "department"
  | "role"
  | "permission"
  | "menu";

export const SETTINGS_ENTITY_TYPE_KEYS: Record<
  SettingsEntityType,
  SettingsEntityTypeKey
> = {
  [SettingsEntityType.APPLICATION]: "application",
  [SettingsEntityType.USER]: "user",
  [SettingsEntityType.DEPARTMENT]: "department",
  [SettingsEntityType.ROLE]: "role",
  [SettingsEntityType.PERMISSION]: "permission",
  [SettingsEntityType.MENU]: "menu",
};

export type SettingsOperationKey =
  | "create"
  | "delete"
  | "edit"
  | "activate"
  | "deactivate"
  | "invite"
  | "cancelInvite"
  | "resendInvite"
  | "associate"
  | "disassociate"
  | "assign"
  | "unassign";

export const SETTINGS_OPERATION_KEYS: Record<
  SettingsOperation,
  SettingsOperationKey
> = {
  [SettingsOperation.CREATE]: "create",
  [SettingsOperation.DELETE]: "delete",
  [SettingsOperation.EDIT]: "edit",
  [SettingsOperation.ACTIVATE]: "activate",
  [SettingsOperation.DEACTIVATE]: "deactivate",
  [SettingsOperation.INVITE]: "invite",
  [SettingsOperation.CANCEL_INVITE]: "cancelInvite",
  [SettingsOperation.RESEND_INVITE]: "resendInvite",
  [SettingsOperation.ASSOCIATE]: "associate",
  [SettingsOperation.DISASSOCIATE]: "disassociate",
  [SettingsOperation.ASSIGN]: "assign",
  [SettingsOperation.UNASSIGN]: "unassign",
};
