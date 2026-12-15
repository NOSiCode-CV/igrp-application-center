import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithIntl } from "@/__tests__/helpers/intl";

const toast = vi.hoisted(() => vi.fn());
vi.mock("@igrp/igrp-framework-react-design-system", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useIGRPToast: () => ({ igrpToast: toast }),
}));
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
const otpResult = vi.hoisted(() => ({
  value: { success: true } as { success: boolean; error?: string },
}));
const asyncBehavior = vi.hoisted(() => ({
  email: "ok" as "ok" | "throw" | "invalid",
  otp: "ok" as "ok" | "throw",
  accept: false,
}));
const invitation = {
  identifierValue: "ana@exemplo.cv",
  invitedBy: "Rui Costa",
  department: { code: "D1", description: "Finanças" },
  roles: [{ code: "R1", description: "Gestor" }],
};

const loaded = { data: invitation, isLoading: false, error: null };
const invitationQuery = vi.hoisted(() => ({
  value: undefined as unknown,
}));

vi.mock("@/features/users/use-users", () => ({
  useCurrentUser: () => ({ data: undefined, isLoading: false }),
  useGetUserInvitationByToken: () => invitationQuery.value ?? loaded,
  useValidateInvitationEmail: () => ({
    isPending: false,
    isSuccess: false,
    mutate: (
      _v: unknown,
      o: { onSuccess: (r: typeof emailResult.value) => void },
    ) => o.onSuccess(emailResult.value),
    mutateAsync: async () => {
      if (asyncBehavior.email === "throw") throw new Error("Network down");
      if (asyncBehavior.email === "invalid")
        return { success: false, error: "Convite não encontrado" };
      return { success: true };
    },
  }),
  useValidateInvitationOtp: () => ({
    isPending: false,
    mutate: vi.fn(),
    mutateAsync: async () => {
      if (asyncBehavior.otp === "throw") throw new Error("Network down");
      return otpResult.value;
    },
  }),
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
    otpResult.value = { success: true };
    asyncBehavior.email = "ok";
    asyncBehavior.otp = "ok";
    toast.mockClear();
    invitationQuery.value = undefined;
    vi.useRealTimers();
  });

  it("offers a retry, not «invalid», when the invitation fails to load", async () => {
    const refetch = vi.fn(async () => {
      invitationQuery.value = undefined;
    });
    invitationQuery.value = {
      data: undefined,
      isLoading: false,
      error: new TypeError("Failed to fetch"),
      refetch,
    };
    renderWithIntl(<AcceptInvitePage />);
    expect(
      await screen.findByRole("heading", {
        name: "Não foi possível abrir o convite",
      }),
    ).toBeTruthy();
    expect(screen.queryByText("Este convite não é válido")).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    });
    expect(refetch).toHaveBeenCalled();
    expect(
      await screen.findByRole("heading", { name: "Confirme o seu email" }),
    ).toBeTruthy();
  });

  it("keeps «invalid» when the API says the invitation does not exist", async () => {
    invitationQuery.value = {
      data: undefined,
      isLoading: false,
      error: new Error("Convite não encontrado"),
      refetch: vi.fn(),
    };
    renderWithIntl(<AcceptInvitePage />);
    expect(
      await screen.findByRole("heading", { name: "Este convite não é válido" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Tentar novamente" }),
    ).toBeNull();
  });

  async function openOtpStep() {
    await openEmailStep();
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ana@exemplo.cv" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    });
    await screen.findByRole("heading", { name: "Código de verificação" });
  }

  // The DS disables resend for 60 s: fake timers must be on before the step opens.
  async function openOtpStepThenResend() {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await openOtpStep();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(61_000);
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Reenviar código" }));
    });
  }

  async function submitCode() {
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "123456" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Verificar" }));
    });
  }

  it("keeps the code step on a wrong code", async () => {
    otpResult.value = { success: false, error: "Código inválido" };
    await openOtpStep();
    await submitCode();
    expect(await screen.findByText(/O código não está correto/)).toBeTruthy();
    expect(screen.getByRole("textbox")).toBeTruthy();
  });

  it("shows a toast, not a wrong-code error, on a network failure", async () => {
    asyncBehavior.otp = "throw";
    await openOtpStep();
    await submitCode();
    await waitFor(() => expect(toast).toHaveBeenCalled());
    expect(toast.mock.calls[0]?.[0]).toMatchObject({ type: "error" });
    expect(screen.queryByText(/O código não está correto/)).toBeNull();
  });

  it("does not report a failed resend as sent", async () => {
    asyncBehavior.email = "throw";
    await openOtpStepThenResend();
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ id: "invite.resend" }),
      ),
    );
    expect(screen.queryByText(/Enviámos um novo código/)).toBeNull();
  });

  it("leaves the code step when a resend says the invitation is gone", async () => {
    asyncBehavior.email = "invalid";
    await openOtpStepThenResend();
    expect(
      await screen.findByRole("heading", { name: "Este convite não é válido" }),
    ).toBeTruthy();
  });

  it("leaves the code step when the invitation expired", async () => {
    otpResult.value = { success: false, error: "Convite expirado" };
    await openOtpStep();
    await submitCode();
    expect(
      await screen.findByRole("heading", { name: "O convite expirou" }),
    ).toBeTruthy();
  });

  it("goes back to the email step on switch account", async () => {
    await openOtpStep();
    fireEvent.click(screen.getByRole("button", { name: /outra conta/i }));
    expect(
      await screen.findByRole("heading", { name: "Confirme o seu email" }),
    ).toBeTruthy();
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
      expect(h1.textContent).toBe("Código de verificação");
      expect(document.activeElement).toBe(h1);
    });
    await submitCode();
    await waitFor(() => {
      const h1 = screen.getByRole("heading", { level: 1 });
      expect(h1.textContent).toBe("Aceitar o convite");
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
