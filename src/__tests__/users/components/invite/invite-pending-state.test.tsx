import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithIntl } from "@/__tests__/helpers/intl";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@igrp/framework-next-ui", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useIGRPBranding: () => ({ logos: {} }),
  IGRPTemplateModeSwitcher: () => null,
}));
vi.mock("@/i18n/session-locale-switcher", () => ({
  SessionLocaleSwitcher: () => null,
}));

import { InvitePendingState } from "@/features/users/components/invite/invite-pending-state";

describe("InvitePendingState", () => {
  it("shows the signed-in email on the pending page", () => {
    renderWithIntl(<InvitePendingState email="ana@exemplo.cv" />);
    expect(
      screen.getByRole("heading", { name: "Tem um convite por aceitar" }),
    ).toBeTruthy();
    const strong = screen.getByText("ana@exemplo.cv");
    expect(strong.tagName).toBe("STRONG");
    expect(strong.parentElement?.textContent).toBe(
      "Entrou como ana@exemplo.cv.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Terminar sessão" }));
    expect(push).toHaveBeenCalledWith("/logout");
  });

  it("hides the email sentence without a session email", () => {
    renderWithIntl(<InvitePendingState />);
    expect(screen.queryByText(/Entrou como/)).toBeNull();
    expect(screen.getByText(/pasta de spam/)).toBeTruthy();
  });
});
