import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { WizardResult } from "@/features/service-accounts/components/wizard/wizard-result";

import { renderWithIntl } from "../../helpers/intl";

const base = {
  kind: "created" as const,
  accountId: "a1",
  accountName: "Sincronização SIGOF",
  roleCount: 2,
};

function renderResult(
  outcome: React.ComponentProps<typeof WizardResult>["outcome"],
) {
  const onDone = vi.fn();
  renderWithIntl(
    <WizardResult
      outcome={outcome}
      onRetry={() => {}}
      isRetrying={false}
      onDone={onDone}
    />,
  );
  return onDone;
}

describe("WizardResult", () => {
  // Board T17 «Fim do assistente».
  it("ends an existing-client account as the board: what it can do, and two ways on", async () => {
    const onDone = renderResult({
      ...base,
      client: { id: "c1", clientId: "sigof-sync" } as never,
      newClient: false,
    });
    expect(
      screen.getByRole("heading", { name: "Conta de serviço criada" }),
    ).toHaveFocus();
    expect(screen.getByText(/já pode obter tokens/)).toHaveTextContent(
      "«Sincronização SIGOF» já pode obter tokens com o cliente sigof-sync e tem 2 perfis.",
    );
    expect(screen.getByRole("link", { name: "Ver cliente" })).toHaveAttribute(
      "href",
      "/settings/accounts/clients/c1",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Ver conta de serviço" }),
    );
    expect(onDone).toHaveBeenCalledWith("a1");
  });

  it("shows a new client's secret first, then the end", async () => {
    renderResult({
      ...base,
      client: {
        id: "c1",
        clientId: "sigof-sync",
        clientSecret: "s3cret",
      } as never,
      newClient: true,
    });
    expect(
      screen.getByRole("heading", { name: "Guarde o segredo do cliente" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Já guardei o segredo" }),
    );
    expect(
      screen.getByRole("heading", { name: "Conta de serviço criada" }),
    ).toHaveFocus();
  });

  it("says the server sent no secret for a new client", () => {
    renderResult({
      ...base,
      client: { id: "c1", clientId: "svc-reports" } as never,
      newClient: true,
    });
    expect(screen.getByText(/não devolveu o segredo/)).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Ver conta de serviço" }),
    ).toBeEnabled();
  });
});
