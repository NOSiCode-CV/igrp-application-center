import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithIntl } from "@/__tests__/helpers/intl";

vi.mock("@igrp/framework-next-ui", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useIGRPBranding: () => ({ logos: {} }),
  IGRPTemplateModeSwitcher: () => null,
}));
vi.mock("@/i18n/session-locale-switcher", () => ({
  SessionLocaleSwitcher: () => null,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams("token=abc"),
}));
vi.mock("next-auth/react", () => ({
  useSession: () => ({ data: { user: {} }, status: "authenticated" }),
}));

const emailResult = vi.hoisted(() => ({
  value: { success: true } as { success: boolean; error?: string },
}));
const invitation = {
  identifierValue: "ana@exemplo.cv",
  invitedBy: "Rui Costa",
  department: { code: "D1", description: "Finanças" },
  roles: [{ code: "R1", description: "Gestor" }],
};

vi.mock("@/features/users/use-users", () => ({
  useCurrentUser: () => ({ data: undefined, isLoading: false }),
  useGetUserInvitationByToken: () => ({
    data: invitation,
    isLoading: false,
    error: null,
  }),
  useValidateInvitationEmail: () => ({
    isPending: false,
    isSuccess: false,
    mutate: (
      _v: unknown,
      o: { onSuccess: (r: typeof emailResult.value) => void },
    ) => o.onSuccess(emailResult.value),
  }),
  useValidateInvitationOtp: () => ({ isPending: false, mutate: vi.fn() }),
  useRespondUserInvitation: () => ({ isPending: false, mutate: vi.fn() }),
}));

import { AcceptInvitePage } from "@/features/users/components/invite/accept-invite-page";
import { toInvitationLike } from "@/features/users/components/invite/invite-response-step";

async function openEmailStep() {
  renderWithIntl(<AcceptInvitePage />);
  return screen.findByRole("heading", { name: "Confirme o seu email" });
}

describe("AcceptInvitePage", () => {
  beforeEach(() => {
    emailResult.value = { success: true };
  });

  it("shows the invalid invitation when the email check says not found", async () => {
    emailResult.value = { success: false, error: "Convite não encontrado" };
    await openEmailStep();
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ana@exemplo.cv" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(
      await screen.findByRole("heading", { name: "Este convite não é válido" }),
    ).toBeTruthy();
  });

  it("moves focus to the new title after each step", async () => {
    await openEmailStep();
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ana@exemplo.cv" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    });
    await waitFor(() => {
      const h1 = screen.getByRole("heading", { level: 1 });
      expect(h1.textContent).toBe("Código de acesso");
      expect(document.activeElement).toBe(h1);
    });
  });

  it("reads the invited email from identifierValue", () => {
    const like = toInvitationLike(invitation);
    expect(like.email).toBe("ana@exemplo.cv");
    expect(like.invitedBy).toBe("Rui Costa");
  });

  it("keeps the submit enabled and shows the format error on submit", async () => {
    await openEmailStep();
    const button = screen.getByRole("button", { name: "Continuar" });
    expect((button as HTMLButtonElement).disabled).toBe(false);
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "isto-nao-e-email" },
    });
    fireEvent.click(button);
    expect(
      await screen.findByText(
        "Indique um email válido, p. ex. nome@dominio.cv.",
      ),
    ).toBeTruthy();
  });
});
