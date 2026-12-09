import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithIntl } from "@/__tests__/helpers/intl";

vi.mock("@igrp/framework-next-ui", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useIGRPBranding: () => ({ logos: {} }),
  IGRPTemplateModeSwitcher: () => null,
}));
vi.mock("@/i18n/session-locale-switcher", () => ({
  SessionLocaleSwitcher: () => null,
}));

import { InviteErrorState } from "@/features/users/components/invite/invite-error-state";

describe("InviteErrorState", () => {
  it("names the signed-in email on the other-account error", () => {
    const onSignOut = vi.fn();
    const onBackHome = vi.fn();
    renderWithIntl(
      <InviteErrorState
        kind="mismatch"
        signedInEmail="ana@exemplo.cv"
        onBackHome={onBackHome}
        onSignOut={onSignOut}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "O convite é para outra conta" }),
    ).toBeTruthy();
    expect(screen.getByText("ana@exemplo.cv").tagName).toBe("STRONG");
    const other = screen.getByRole("button", { name: "Usar outra conta" });
    expect(other.getAttribute("data-variant")).not.toBe("destructive");
    fireEvent.click(other);
    expect(onSignOut).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Voltar ao início" }));
    expect(onBackHome).toHaveBeenCalled();
  });

  it("omits the email when the session has none", () => {
    renderWithIntl(
      <InviteErrorState
        kind="mismatch"
        onBackHome={vi.fn()}
        onSignOut={vi.fn()}
      />,
    );
    expect(
      screen.getByText(
        "O convite foi enviado para outro email. Entre com a conta certa para o aceitar.",
      ),
    ).toBeTruthy();
  });

  it("uses the board copy for invalid and expired", () => {
    const { unmount } = renderWithIntl(
      <InviteErrorState kind="invalid" onBackHome={vi.fn()} />,
    );
    expect(
      screen.getByRole("heading", { name: "Este convite não é válido" }),
    ).toBeTruthy();
    expect(screen.getByText(/estar incompleta/)).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Usar outra conta" }),
    ).toBeNull();
    unmount();
    renderWithIntl(<InviteErrorState kind="expired" onBackHome={vi.fn()} />);
    expect(
      screen.getByRole("heading", { name: "O convite expirou" }),
    ).toBeTruthy();
    expect(screen.getByText(/O prazo deste convite terminou/)).toBeTruthy();
  });
});
