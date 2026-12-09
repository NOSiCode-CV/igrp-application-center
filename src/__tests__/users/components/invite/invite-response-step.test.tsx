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
