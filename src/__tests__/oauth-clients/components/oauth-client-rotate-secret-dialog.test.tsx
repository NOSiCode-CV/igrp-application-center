import type { ReactNode } from "react";

import type { OAuthClientDTO } from "@igrp/platform-access-management-client-ts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { rotateOAuthClientSecret } from "@/actions/oauth-clients";

vi.mock("@/actions/oauth-clients", () => ({
  rotateOAuthClientSecret: vi.fn(),
  createOAuthClient: vi.fn(),
  listOAuthClients: vi.fn(),
  getOAuthClient: vi.fn(),
  updateOAuthClient: vi.fn(),
  deleteOAuthClient: vi.fn(),
  setOAuthClientActive: vi.fn(),
}));
vi.mock("@/actions/service-accounts", () => ({
  listServiceAccounts: vi.fn(),
  setServiceAccountActive: vi.fn(),
}));

import { OAuthClientRotateSecretDialog } from "@/features/oauth-clients/components/oauth-client-rotate-secret-dialog";

const CLIENT: OAuthClientDTO = {
  id: "u1",
  clientId: "my-invoice",
  active: true,
  accessTokenTtl: 1,
  refreshTokenTtl: 1,
  authorizationCodeTtl: 1,
  scopes: [],
  redirectUris: [],
  grantTypes: ["client_credentials"],
};

function renderDialog(linkedAccountName?: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  const onOpenChange = vi.fn();
  render(
    <OAuthClientRotateSecretDialog
      client={CLIENT}
      linkedAccountName={linkedAccountName}
      open
      onOpenChange={onOpenChange}
    />,
    { wrapper },
  );
  return { onOpenChange, qc };
}

const confirmButton = () =>
  screen.getByRole("button", { name: /Gerar novo segredo/ });

describe("OAuthClientRotateSecretDialog", () => {
  beforeEach(() => vi.mocked(rotateOAuthClientSecret).mockReset());

  it("lists the consequences of a new secret", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderDialog();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    // A list inside the description <p> is invalid HTML.
    const described = document.getElementById(
      screen.getByRole("alertdialog").getAttribute("aria-describedby") ?? "",
    );
    expect(described).toHaveTextContent(
      "O segredo atual deixa de funcionar de imediato.",
    );
    expect(described?.querySelector("ul") ?? null).toBeNull();
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    error.mockRestore();
    warn.mockRestore();
  });

  it("asks first, naming the client and the linked service account", () => {
    renderDialog("Faturação batch");
    expect(
      screen.getByRole("alertdialog", {
        name: "Gerar um novo segredo para «my-invoice»?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "O segredo atual deixa de funcionar de imediato, também para a conta de serviço «Faturação batch».",
      ),
    ).toBeInTheDocument();
    expect(rotateOAuthClientSecret).not.toHaveBeenCalled();
  });

  it("shows the new secret once and closes on «Já guardei o segredo»", async () => {
    vi.mocked(rotateOAuthClientSecret).mockResolvedValueOnce({
      success: true,
      data: { ...CLIENT, clientSecret: "n3w" },
    });
    const { onOpenChange } = renderDialog();
    await userEvent.click(confirmButton());

    expect(
      await screen.findByRole("dialog", {
        name: "Guarde o segredo do cliente",
      }),
    ).toBeInTheDocument();
    expect(rotateOAuthClientSecret).toHaveBeenCalledWith("u1");
    expect(screen.getByLabelText("Segredo do cliente")).toHaveAttribute(
      "type",
      "password",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Já guardei o segredo" }),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("drops the new secret from the mutation cache once shown", async () => {
    vi.mocked(rotateOAuthClientSecret).mockResolvedValueOnce({
      success: true,
      data: { ...CLIENT, clientSecret: "n3w" },
    });
    const { qc } = renderDialog();
    await userEvent.click(confirmButton());
    await screen.findByText("Guarde o segredo do cliente");
    for (const m of qc.getMutationCache().getAll()) {
      expect(JSON.stringify(m.state.data ?? null)).not.toContain("n3w");
    }
  });

  it("asks before closing an unconfirmed secret", async () => {
    vi.mocked(rotateOAuthClientSecret).mockResolvedValueOnce({
      success: true,
      data: { ...CLIENT, clientSecret: "n3w" },
    });
    const { onOpenChange } = renderDialog();
    await userEvent.click(confirmButton());
    await screen.findByText("Guarde o segredo do cliente");

    await userEvent.keyboard("{Escape}");

    expect(
      await screen.findByText("Fechar sem guardar o segredo?"),
    ).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(
      screen.getByRole("button", { name: "Fechar mesmo assim" }),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Voltar ao segredo" }),
    );
    expect(screen.getByLabelText("Segredo do cliente")).toBeInTheDocument();
  });

  it("says so when the server returns no secret", async () => {
    vi.mocked(rotateOAuthClientSecret).mockResolvedValueOnce({
      success: true,
      data: CLIENT,
    });
    renderDialog();
    await userEvent.click(confirmButton());
    expect(
      await screen.findByText(/O servidor não devolveu o novo segredo/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fechar" })).toBeEnabled();
  });

  it("stays on the confirmation when the rotation fails", async () => {
    vi.mocked(rotateOAuthClientSecret).mockResolvedValueOnce({
      success: false,
      error: "Not found",
      status: 404,
    });
    // The action throws on failure so the dialog stays open; the alert dialog reports it.
    const report = vi
      .spyOn(globalThis, "reportError")
      .mockImplementation(() => {});
    const { onOpenChange } = renderDialog();
    await userEvent.click(confirmButton());
    await waitFor(() => expect(rotateOAuthClientSecret).toHaveBeenCalled());
    await waitFor(() =>
      expect(report).toHaveBeenCalledWith(
        expect.objectContaining({ message: "Not found" }),
      ),
    );
    report.mockRestore();
    expect(confirmButton()).toBeInTheDocument();
    expect(
      screen.queryByText("Guarde o segredo do cliente"),
    ).not.toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
