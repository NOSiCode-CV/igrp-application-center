"use server";

import type {
  OAuthClientDTO,
  ServiceAccountDTO,
  ServiceAccountRequestDTO,
} from "@igrp/platform-access-management-client-ts";
import { getTranslations } from "next-intl/server";

import {
  type OAuthClientInput,
  withActive,
} from "@/features/oauth-clients/lib/oauth-client-request";
import { toServiceAccountRequest } from "@/features/service-accounts/lib/service-account-request";
import {
  mergeScopedSelection,
  permissionIdsOf,
  permissionNamesOf,
  roleIdsOf,
} from "@/features/service-accounts/lib/service-account-utils";
import {
  CLIENT_CREATE_PERMISSION,
  CLIENT_DELETE_PERMISSION,
  CLIENT_UPDATE_PERMISSION,
} from "@/lib/constants";
import { toActionError } from "@/lib/utilities";

import { getClientAccess } from "./access-client";
import { callApi } from "./call-api";
import { clientPermissionDenied } from "./client-permission";
import { createOAuthClient } from "./oauth-clients";
import type { AccessClient, ActionResult } from "./types";

export type ActivationStep = "client" | "serviceAccount";

export type SetActiveResult =
  | { success: true; data: null }
  | {
      success: false;
      error: string;
      status?: number;
      failedStep: ActivationStep;
    };

export async function listServiceAccounts(): Promise<
  ActionResult<ServiceAccountDTO[]>
> {
  return callApi(
    "[service-accounts] Erro ao carregar contas de serviço:",
    (client) => client.serviceAccounts.listServiceAccounts(),
  );
}

/**
 * Deactivation turns off BOTH the service account and its OAuth client
 * (CONTEXT.md → Deactivation). Order matters: on deactivate the client goes
 * first because that is what actually blocks authentication; on reactivate
 * the service account goes first so the identity never authenticates without
 * its roles. Stops at the first failure and reports the step.
 */
export async function setServiceAccountActive(
  id: string,
  active: boolean,
): Promise<SetActiveResult> {
  const denied = await clientPermissionDenied(CLIENT_UPDATE_PERMISSION);
  if (denied) return { ...denied, failedStep: "serviceAccount" };
  const client = await getClientAccess();

  let step: ActivationStep = "serviceAccount";
  try {
    const sa = (await client.serviceAccounts.getServiceAccount(id)).data;
    step = "client";
    const oauth = (await client.oauthClients.getOAuthClient(sa.oauthClientId))
      .data;

    const updateClient = async () => {
      step = "client";
      await client.oauthClients.updateOAuthClient(
        oauth.id,
        withActive(oauth, active),
      );
    };
    const updateAccount = async () => {
      step = "serviceAccount";
      await client.serviceAccounts.updateServiceAccount(id, {
        ...toServiceAccountRequest(sa),
        // A service account never has its own application (spec §1): send
        // the client's, so any earlier drift is healed on the next toggle.
        applicationId: oauth.applicationId,
        active,
      });
    };

    if (active) {
      await updateAccount();
      await updateClient();
    } else {
      await updateClient();
      await updateAccount();
    }
    return { success: true, data: null };
  } catch (error) {
    console.error(`[service-account-active] Falhou no passo ${step}:`, error);
    return { success: false, failedStep: step, ...toActionError(error) };
  }
}

/** What the UI sends: never an applicationId — it always comes from the client (spec §1). */
export type ServiceAccountInput = Omit<
  ServiceAccountRequestDTO,
  "applicationId"
>;
export type ServiceAccountIdentity = { name: string; description?: string };
/**
 * What the UI sends to change access: a CHANGE, never a full set. The server
 * applies it to a fresh GET so a stale cache (or a concurrent save from
 * another section) can't overwrite ids it never saw.
 */
export type AccessChange = {
  roles?: { scope: number[]; selected: number[] } | { remove: number[] };
  permissions?:
    | { scope: number[]; selected: number[] }
    | { remove: { id: number; name: string }[] };
};

async function applicationOf(client: AccessClient, oauthClientId: string) {
  return (await client.oauthClients.getOAuthClient(oauthClientId)).data
    .applicationId;
}

/**
 * PUT replaces everything: start from a fresh GET, heal applicationId, apply
 * the patch (computed from that same fresh account when it is a function).
 */
async function putFromFresh(
  client: AccessClient,
  id: string,
  patch:
    | Partial<ServiceAccountRequestDTO>
    | ((fresh: ServiceAccountDTO) => Partial<ServiceAccountRequestDTO>),
) {
  const sa = (await client.serviceAccounts.getServiceAccount(id)).data;
  const applicationId = await applicationOf(client, sa.oauthClientId);
  const request: ServiceAccountRequestDTO = {
    ...toServiceAccountRequest(sa),
    applicationId,
    ...(typeof patch === "function" ? patch(sa) : patch),
  };
  const result = await client.serviceAccounts.updateServiceAccount(id, request);
  return { fresh: sa, request, data: result.data };
}

function applyChange(
  fresh: readonly number[],
  change: { scope: number[]; selected: number[] } | { remove: number[] },
): number[] {
  if ("remove" in change) {
    const removed = new Set(change.remove);
    return fresh.filter((id) => !removed.has(id));
  }
  return mergeScopedSelection(fresh, change.scope, change.selected);
}

function countNames(names: readonly string[]) {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return counts;
}

/**
 * On backends without `permissions` pairs, direct-permission removal pairs ids
 * with names by position (see `pairDirectPermissions`), which the backend
 * confirmed is unreliable (ACCOUNTS_BACKEND_RESPONSES.md §1). Confirm from the
 * PUT response: every removed name went away once, every other name stayed.
 * With pairs the check always passes; it costs no extra request.
 * Counted, because a name can repeat across departments.
 */
function removalConfirmed(
  before: readonly string[],
  after: readonly string[],
  removed: readonly string[],
) {
  const expected = countNames(before);
  for (const name of removed) {
    expected.set(name, Math.max(0, (expected.get(name) ?? 0) - 1));
  }
  const actual = countNames(after);
  for (const [name, count] of expected) {
    if ((actual.get(name) ?? 0) !== count) return false;
  }
  return true;
}

async function actionError(
  key: "permissionRemovalUnconfirmed" | "permissionRollbackFailed",
) {
  const t = await getTranslations("errors.actions");
  return { success: false as const, error: t(key) };
}

export async function getServiceAccount(
  id: string,
): Promise<ActionResult<ServiceAccountDTO>> {
  return callApi(
    "[service-account] Erro ao carregar conta de serviço:",
    (client) => client.serviceAccounts.getServiceAccount(id),
  );
}

export async function createServiceAccount(
  input: ServiceAccountInput,
): Promise<ActionResult<ServiceAccountDTO>> {
  const denied = await clientPermissionDenied(CLIENT_CREATE_PERMISSION);
  if (denied) return denied;
  return callApi(
    "[service-account-create] Erro ao criar conta de serviço:",
    async (client) =>
      client.serviceAccounts.createServiceAccount({
        ...input,
        applicationId: await applicationOf(client, input.oauthClientId),
      }),
  );
}

export async function updateServiceAccountIdentity(
  id: string,
  identity: ServiceAccountIdentity,
): Promise<ActionResult<ServiceAccountDTO>> {
  const denied = await clientPermissionDenied(CLIENT_UPDATE_PERMISSION);
  if (denied) return denied;
  return callApi(
    "[service-account-identity] Erro ao guardar identidade:",
    (client) =>
      putFromFresh(client, id, {
        name: identity.name,
        description: identity.description,
      }),
  );
}

export async function setServiceAccountAccess(
  id: string,
  change: AccessChange,
): Promise<ActionResult<ServiceAccountDTO>> {
  const denied = await clientPermissionDenied(CLIENT_UPDATE_PERMISSION);
  if (denied) return denied;
  const client = await getClientAccess();
  try {
    const { fresh, request, data } = await putFromFresh(client, id, (sa) => {
      const patch: Partial<ServiceAccountRequestDTO> = {};
      if (change.roles) {
        patch.roleIds = applyChange(roleIdsOf(sa), change.roles);
      }
      if (change.permissions) {
        const p = change.permissions;
        patch.permissionIds = applyChange(
          permissionIdsOf(sa),
          "remove" in p ? { remove: p.remove.map((r) => r.id) } : p,
        );
      }
      return patch;
    });
    const permissions = change.permissions;
    if (
      permissions &&
      "remove" in permissions &&
      !removalConfirmed(
        permissionNamesOf(fresh),
        permissionNamesOf(data),
        permissions.remove.map((r) => r.name),
      )
    ) {
      // Positional pairing guessed wrong: put the previous set back.
      try {
        await client.serviceAccounts.updateServiceAccount(id, {
          ...request,
          permissionIds: permissionIdsOf(fresh),
        });
      } catch (rollbackError) {
        // The wrong permission may now be gone: say so, not just the API error.
        console.error(
          "[service-account-access] Falhou a reposição das permissões:",
          rollbackError,
        );
        return actionError("permissionRollbackFailed");
      }
      return actionError("permissionRemovalUnconfirmed");
    }
    return { success: true, data };
  } catch (error) {
    console.error("[service-account-access] Erro ao guardar acessos:", error);
    return { success: false, ...toActionError(error) };
  }
}

export type CreateWithClientResult =
  | {
      success: true;
      data: { client: OAuthClientDTO; account: ServiceAccountDTO };
    }
  | {
      success: false;
      failedStep: "client";
      error: string;
      status?: number;
      fieldErrors?: Record<string, string>;
      fieldSummary?: string;
    }
  | {
      success: false;
      failedStep: "serviceAccount";
      error: string;
      status?: number;
      fieldErrors?: Record<string, string>;
      fieldSummary?: string;
      /** Carries the raw clientSecret — the UI must still disclose it. */
      client: OAuthClientDTO;
    };

/**
 * Spec §3.1: POST client → POST account. If the account step fails the new
 * client (and its one-time secret) is returned so the UI can still show the
 * secret and retry `createServiceAccount` against it.
 */
export async function createServiceAccountWithNewClient(
  clientInput: OAuthClientInput,
  account: Omit<ServiceAccountInput, "oauthClientId">,
): Promise<CreateWithClientResult> {
  if (!clientInput.grantTypes.includes("client_credentials")) {
    const t = await getTranslations("errors.actions");
    return {
      success: false,
      failedStep: "client",
      status: 422,
      error: t("clientCredentialsRequired"),
    };
  }
  // Before creating the client: a session that expires after the POST would
  // throw here and lose the one-time secret.
  const client = await getClientAccess();
  const created = await createOAuthClient(clientInput);
  if (!created.success) {
    return {
      success: false,
      failedStep: "client",
      error: created.error,
      status: created.status,
      fieldErrors: created.fieldErrors,
      fieldSummary: created.fieldSummary,
    };
  }
  try {
    const result = await client.serviceAccounts.createServiceAccount({
      ...account,
      oauthClientId: created.data.id,
      applicationId: created.data.applicationId,
    });
    return {
      success: true,
      data: { client: created.data, account: result.data },
    };
  } catch (error) {
    console.error(
      "[service-account-create-with-client] Cliente criado, conta falhou:",
      error,
    );
    return {
      success: false,
      failedStep: "serviceAccount",
      client: created.data,
      ...toActionError(error),
    };
  }
}

export type DeleteServiceAccountResult =
  | { success: true; data: null }
  | {
      success: false;
      failedStep: ActivationStep;
      error: string;
      status?: number;
      oauthClientId?: string;
    };

/** Spec §5.6: DELETE account → (optional) DELETE its client. */
export async function deleteServiceAccount(
  id: string,
  { alsoDeleteClient }: { alsoDeleteClient: boolean },
): Promise<DeleteServiceAccountResult> {
  const denied = await clientPermissionDenied(CLIENT_DELETE_PERMISSION);
  if (denied) return { ...denied, failedStep: "serviceAccount" };
  const client = await getClientAccess();
  let step: ActivationStep = "serviceAccount";
  let oauthClientId: string | undefined;
  try {
    const sa = (await client.serviceAccounts.getServiceAccount(id)).data;
    oauthClientId = sa.oauthClientId;
    await client.serviceAccounts.deleteServiceAccount(id);
    if (alsoDeleteClient) {
      step = "client";
      await client.oauthClients.deleteOAuthClient(sa.oauthClientId);
    }
    return { success: true, data: null };
  } catch (error) {
    console.error(`[service-account-delete] Falhou no passo ${step}:`, error);
    return {
      success: false,
      failedStep: step,
      oauthClientId,
      ...toActionError(error),
    };
  }
}
