import type { ServiceAccountInput } from "@/actions/service-accounts";
import type { OAuthClientFormValues } from "@/features/oauth-clients/oauth-client-schemas";

import type { ServiceAccountIdentityValues } from "../service-account-schemas";
import {
  formatAccessSummary,
  type ServiceAccountsTranslator,
} from "./service-account-utils";

/** Board T16: 1 Dados da conta, 2 Cliente OAuth, 3 Perfis e permissões. */
export type WizardStep = 1 | 2 | 3;

export type ClientChoice =
  | { kind: "existing"; oauthClientId: string }
  | { kind: "new"; values: OAuthClientFormValues };

export type PickedRole = { id: number; code: string; departmentCode: string };
export type PickedPermission = {
  id: number;
  name: string;
  departmentCode: string;
};

/** Nothing is persisted until the final submit (spec §5.4). */
export interface WizardState {
  step: WizardStep;
  client?: ClientChoice;
  identity?: ServiceAccountIdentityValues;
  /**
   * What was typed in step 1 but not confirmed with Continuar — kept when the
   * admin goes back (Voltar, or a click in the step list) so nothing is lost.
   * It never counts as a completed step.
   */
  identityDraft?: ServiceAccountIdentityValues;
  roles: PickedRole[];
  permissions: PickedPermission[];
}

export type WizardAction =
  | { type: "chooseClient"; client: ClientChoice }
  | { type: "setIdentity"; identity: ServiceAccountIdentityValues }
  | { type: "saveIdentityDraft"; identity: ServiceAccountIdentityValues }
  | { type: "setRoles"; roles: PickedRole[] }
  | { type: "setPermissions"; permissions: PickedPermission[] }
  | { type: "goTo"; step: WizardStep };

/** A client given by the URL (?oauthClientId) is preselected for step 2. */
export function initialWizardState(oauthClientId?: string): WizardState {
  return {
    step: 1,
    client: oauthClientId ? { kind: "existing", oauthClientId } : undefined,
    roles: [],
    permissions: [],
  };
}

export function canGoTo(state: WizardState, step: WizardStep): boolean {
  if (step === 1) return true;
  if (step === 2) return !!state.identity;
  return !!state.identity && !!state.client;
}

export function wizardReducer(
  state: WizardState,
  action: WizardAction,
): WizardState {
  switch (action.type) {
    case "setIdentity":
      return {
        ...state,
        identity: action.identity,
        identityDraft: undefined,
        step: 2,
      };
    case "chooseClient":
      return { ...state, client: action.client, step: 3 };
    case "saveIdentityDraft":
      return { ...state, identityDraft: action.identity };
    case "setRoles":
      return { ...state, roles: action.roles };
    case "setPermissions":
      return { ...state, permissions: action.permissions };
    case "goTo":
      return canGoTo(state, action.step)
        ? { ...state, step: action.step }
        : state;
  }
}

export function toAccountInput(
  state: WizardState,
): Omit<ServiceAccountInput, "oauthClientId"> {
  if (!state.identity) throw new Error("Wizard identity step not completed");
  return {
    name: state.identity.name.trim(),
    description: state.identity.description.trim() || undefined,
    active: state.identity.active,
    roleIds: state.roles.map((r) => r.id),
    permissionIds: state.permissions.map((p) => p.id),
  };
}

export function stepSummary(
  state: WizardState,
  step: WizardStep,
  t: ServiceAccountsTranslator,
  clientLabel?: (oauthClientId: string) => string,
): string | undefined {
  if (step === 1) return state.identity?.name.trim();
  if (step === 2) {
    // A preselected client is not a finished step until Continuar on step 2.
    if (!state.client || !state.identity) return undefined;
    return state.client.kind === "new"
      ? t("wizard.newSummary", { clientId: state.client.values.clientId })
      : (clientLabel?.(state.client.oauthClientId) ??
          state.client.oauthClientId);
  }
  return state.client && state.identity
    ? formatAccessSummary(t, state.roles.length, state.permissions.length)
    : undefined;
}
