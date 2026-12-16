import { fireEvent, screen, waitFor } from "@testing-library/react";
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

import { InviteResponseStep } from "@/features/users/components/invite/invite-response-step";

describe("InviteResponseStep reject", () => {
  it("asks before rejecting", async () => {
    const onReject = vi.fn();
    renderWithIntl(
      <InviteResponseStep
        invitation={{ email: "ana@exemplo.cv" }}
        isSubmitting={false}
        onAccept={vi.fn()}
        onReject={onReject}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Recusar" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Recusar o convite?");
    expect(onReject).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Recusar convite" }));
    await waitFor(() => expect(onReject).toHaveBeenCalledTimes(1));
  });
});

// Board T21 (decision 2026-12-16): the invitation names its department, not an
// application (the API has none), and the email row is gone.
describe("InviteResponseStep details", () => {
  it("shows department, roles and inviter, without the email, and names the department when refusing", async () => {
    renderWithIntl(
      <InviteResponseStep
        invitation={{
          email: "ana@exemplo.cv",
          department: { code: "RH", description: "Recursos Humanos" },
          roles: [{ code: "GESTOR", description: "Gestor" }],
          invitedBy: "Marta Silva",
        }}
        isSubmitting={false}
        onAccept={vi.fn()}
        onReject={vi.fn()}
      />,
    );
    expect(screen.queryByText("ana@exemplo.cv")).toBeNull();
    expect(screen.getByText("Recursos Humanos")).toBeInTheDocument();
    expect(screen.getByText("Marta Silva")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Recusar" }));
    expect(await screen.findByRole("alertdialog")).toHaveTextContent(
      "Recusar o convite para Recursos Humanos?",
    );
  });
});
