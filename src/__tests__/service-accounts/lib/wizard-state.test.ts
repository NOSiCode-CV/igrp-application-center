import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";

import {
  canGoTo,
  initialWizardState,
  stepSummary,
  toAccountInput,
  wizardReducer,
} from "@/features/service-accounts/lib/wizard-state";
import { machineClientFormValues } from "@/features/service-accounts/service-account-schemas";
import pt from "@/i18n/messages/pt.json";

const t = createTranslator({
  locale: "pt",
  messages: pt,
  namespace: "serviceAccounts",
});

const identity = { name: " Nightly ETL ", description: "", active: true };

describe("wizard state", () => {
  it("starts at step 1, with a deep-linked client preselected", () => {
    expect(initialWizardState().step).toBe(1);
    expect(initialWizardState("c1")).toMatchObject({
      step: 1,
      client: { kind: "existing", oauthClientId: "c1" },
    });
  });

  it("follows the board order: account details, OAuth client, access", () => {
    let s = initialWizardState();
    s = wizardReducer(s, { type: "setIdentity", identity });
    expect(s.step).toBe(2);
    s = wizardReducer(s, {
      type: "chooseClient",
      client: { kind: "existing", oauthClientId: "c1" },
    });
    expect(s.step).toBe(3);
  });

  it("only jumps back to reachable steps", () => {
    const s = initialWizardState();
    expect(canGoTo(s, 1)).toBe(true);
    expect(canGoTo(s, 2)).toBe(false);
    expect(wizardReducer(s, { type: "goTo", step: 3 }).step).toBe(1);
    const named = wizardReducer(s, { type: "setIdentity", identity });
    expect(canGoTo(named, 2)).toBe(true);
    expect(canGoTo(named, 3)).toBe(false);
    const done = wizardReducer(named, {
      type: "chooseClient",
      client: { kind: "existing", oauthClientId: "c1" },
    });
    expect(wizardReducer(done, { type: "goTo", step: 1 }).step).toBe(1);
    // Going back keeps later answers.
    expect(wizardReducer(done, { type: "goTo", step: 1 }).client).toEqual({
      kind: "existing",
      oauthClientId: "c1",
    });
  });

  it("builds the account input from identity and access", () => {
    let s = wizardReducer(initialWizardState("c1"), {
      type: "setIdentity",
      identity,
    });
    s = wizardReducer(s, {
      type: "setRoles",
      roles: [{ id: 1, code: "r", departmentCode: "D" }],
    });
    s = wizardReducer(s, {
      type: "setPermissions",
      permissions: [{ id: 9, name: "p", departmentCode: "D" }],
    });
    expect(toAccountInput(s)).toEqual({
      name: "Nightly ETL",
      description: undefined,
      active: true,
      roleIds: [1],
      permissionIds: [9],
    });
  });

  it("summarises completed steps", () => {
    const named = wizardReducer(initialWizardState(), {
      type: "setIdentity",
      identity,
    });
    expect(stepSummary(named, 1, t)).toBe("Nightly ETL");
    // No client chosen yet.
    expect(stepSummary(named, 2, t)).toBeUndefined();
    const newClient = wizardReducer(named, {
      type: "chooseClient",
      client: {
        kind: "new",
        values: { ...machineClientFormValues(), clientId: "nightly-etl-m2m" },
      },
    });
    expect(stepSummary(newClient, 2, t)).toBe("Novo: nightly-etl-m2m");
    const existing = wizardReducer(initialWizardState("c1"), {
      type: "setIdentity",
      identity,
    });
    expect(stepSummary(existing, 2, t, () => "etl-runner")).toBe("etl-runner");
    expect(stepSummary(existing, 3, t)).toBe("Sem acesso");
    expect(stepSummary(initialWizardState(), 1, t)).toBeUndefined();
  });

  it("keeps an unconfirmed identity draft without completing step 1", () => {
    const draft = { name: "Nightly", description: "", active: true };
    const s1 = wizardReducer(initialWizardState("c1"), {
      type: "saveIdentityDraft",
      identity: draft,
    });
    expect(s1.identityDraft).toEqual(draft);
    expect(canGoTo(s1, 2)).toBe(false);

    const s2 = wizardReducer(s1, { type: "setIdentity", identity: draft });
    expect(s2.identity).toEqual(draft);
    expect(s2.identityDraft).toBeUndefined();
  });
});
