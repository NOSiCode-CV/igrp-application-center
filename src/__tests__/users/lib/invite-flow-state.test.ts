import { describe, expect, it } from "vitest";

import {
  classifyInviteError,
  inviteFlowReducer,
  type Step,
} from "@/features/users/components/invite/invite-flow-state";

describe("classifyInviteError", () => {
  it.each([
    ["O convite expirou.", "expired"],
    ["The invitation has expired.", "expired"],
    ["L’invitation a expiré.", "expired"],
    ["O email não corresponde ao convite.", "mismatch"],
    ["The email does not match the invitation.", "mismatch"],
    ["L’e-mail ne correspond pas à l’invitation.", "mismatch"],
    ["Cet e-mail n’appartient pas à l’invitation.", "mismatch"],
    ["Erro interno do servidor", "other"],
    [undefined, "other"],
  ] as const)("%s → %s", (message, expected) => {
    expect(classifyInviteError(message)).toBe(expected);
  });

  it("classifies not-found and already-used as invalid", () => {
    for (const msg of [
      "Convite não encontrado",
      "Convite já utilizado",
      "Invitation not found",
      "Invitation already used",
      "Invitation introuvable",
      "Invitation déjà utilisée",
    ])
      expect(classifyInviteError(msg)).toBe("invalid");
  });

  it("still classifies expiry before invalid", () => {
    expect(classifyInviteError("Convite expirado")).toBe("expired");
  });
});

describe("inviteFlowReducer invitation-invalid", () => {
  it("moves an in-flight step to invalid-invitation", () => {
    for (const state of [
      { kind: "email-entry" },
      { kind: "otp-entry", email: "a@b.cv" },
    ] as const)
      expect(
        inviteFlowReducer(state as Step, {
          type: "invitation-invalid",
        }),
      ).toEqual({ kind: "invalid-invitation" });
  });

  it("ignores the action on a terminal step", () => {
    expect(
      inviteFlowReducer({ kind: "response" }, { type: "invitation-invalid" }),
    ).toEqual({ kind: "response" });
  });
});

describe("inviteFlowReducer load failure", () => {
  it("a failed load goes to load-failed, and retry starts the bootstrap again", () => {
    const failed = inviteFlowReducer(
      { kind: "bootstrapping" },
      { type: "bootstrap-error" },
    );
    expect(failed).toEqual({ kind: "load-failed" });
    expect(inviteFlowReducer(failed, { type: "retry" })).toEqual({
      kind: "bootstrapping",
    });
  });
});
