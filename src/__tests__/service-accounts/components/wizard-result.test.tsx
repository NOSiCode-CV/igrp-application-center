import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { WizardResult } from "@/features/service-accounts/components/wizard/wizard-result";

import { renderWithIntl } from "../../helpers/intl";

const client = { id: "c1", clientId: "svc-reports" } as never;

describe("WizardResult", () => {
  it("says the server sent no secret, and lets the admin leave without the tick", async () => {
    const onDone = vi.fn();
    renderWithIntl(
      <WizardResult
        outcome={{ kind: "created", client, accountId: "a1" }}
        onRetry={() => {}}
        isRetrying={false}
        onDone={onDone}
      />,
    );
    expect(screen.getByText(/não devolveu o segredo/)).toBeVisible();
    expect(screen.queryByLabelText("Client secret")).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Concluir — ver conta" }),
    );
    expect(onDone).toHaveBeenCalledWith("a1");
  });
});
