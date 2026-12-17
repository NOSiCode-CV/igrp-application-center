import type {
  OAuthGrantType,
  ServiceAccountDTO,
} from "@igrp/platform-access-management-client-ts";
import type { useTranslations } from "next-intl";

/** `useTranslations("oauthClients")` / `getTranslations("oauthClients")` result. */
export type OAuthClientsTranslator = ReturnType<
  typeof useTranslations<"oauthClients">
>;

/** Order matches the grant-type cards in the design canvas. */
export const GRANT_TYPES: readonly {
  value: OAuthGrantType;
  descriptionKey:
    | "authorizationCode"
    | "refreshToken"
    | "clientCredentials"
    | "deviceCode";
}[] = [
  { value: "authorization_code", descriptionKey: "authorizationCode" },
  { value: "refresh_token", descriptionKey: "refreshToken" },
  { value: "client_credentials", descriptionKey: "clientCredentials" },
  { value: "device_code", descriptionKey: "deviceCode" },
] as const;

/**
 * Grant types in words: "names" for the list («Código de autorização, token de
 * atualização»), "labels" with the protocol term for forms and details.
 * Unknown grant types show as sent by the server.
 */
export function formatGrantTypes(
  t: OAuthClientsTranslator,
  grantTypes: readonly string[],
  style: "grantNames" | "grantLabels",
): string {
  return grantTypes
    .map((g, i) => {
      const known = GRANT_TYPES.find((x) => x.value === g);
      const text = known ? t(`${style}.${known.descriptionKey}`) : g;
      // Sentence case: only the first item keeps its capital.
      return i === 0 || !known
        ? text
        : text.charAt(0).toLocaleLowerCase() + text.slice(1);
    })
    .join(", ");
}

/**
 * «Confidencial» = authorization_code with a secret (every client this API
 * registers gets one); «Máquina» = no user. The API has no public client.
 */
export type ClientKind = "web" | "machine";

export function getClientKind(grantTypes: readonly string[]): ClientKind {
  return grantTypes.includes("authorization_code") ? "web" : "machine";
}

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1"]);

/** `https://` anywhere; plain `http://` only on the loopback host (dev). */
export function isAllowedRedirectUri(uri: string): boolean {
  let url: URL;
  try {
    url = new URL(uri);
  } catch {
    return false;
  }
  if (url.protocol === "https:") return true;
  return url.protocol === "http:" && LOOPBACK_HOSTS.has(url.hostname);
}

const UNITS = [
  { size: 86_400, key: "days" },
  { size: 3_600, key: "hours" },
  { size: 60, key: "minutes" },
] as const;

/** Largest unit that divides exactly; otherwise seconds. Empty when unknown. */
export function formatSeconds(
  t: OAuthClientsTranslator,
  seconds: number | undefined,
): string {
  if (seconds === undefined || !Number.isFinite(seconds) || seconds <= 0)
    return "";
  for (const unit of UNITS) {
    if (seconds % unit.size === 0) {
      return t(`duration.${unit.key}`, { count: seconds / unit.size });
    }
  }
  return t("duration.seconds", { count: seconds });
}

export function findLinkedServiceAccount(
  accounts: readonly ServiceAccountDTO[] | undefined,
  oauthClientId: string,
): { account: ServiceAccountDTO | undefined; duplicate: boolean } {
  const linked = (accounts ?? []).filter(
    (a) => a.oauthClientId === oauthClientId,
  );
  return { account: linked[0], duplicate: linked.length > 1 };
}

/**
 * Why this client cannot be deleted, or `null` when it can. A linked service
 * account must go first; an unknown link state fails safe the same way.
 */
export function getDeleteBlockedReason(
  t: OAuthClientsTranslator,
  linkedAccount: { name: string } | undefined,
  linkUnknown: boolean | undefined,
): string | null {
  if (linkedAccount)
    return t("deleteBlockedByAccount", { name: linkedAccount.name });
  return linkUnknown ? t("linkUnknown") : null;
}
