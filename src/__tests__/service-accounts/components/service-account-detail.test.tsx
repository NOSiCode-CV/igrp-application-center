import type { ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { updateServiceAccountIdentity } from "@/actions/service-accounts";
import { oauthClientKeys } from "@/features/oauth-clients/query-keys";
import { serviceAccountKeys } from "@/features/service-accounts/query-keys";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/actions/oauth-clients", () => ({
  listOAuthClients: vi.fn(),
  getOAuthClient: vi.fn(),
  createOAuthClient: vi.fn(),
  updateOAuthClient: vi.fn(),
  deleteOAuthClient: vi.fn(),
  setOAuthClientActive: vi.fn(),
}));
vi.mock("@/actions/service-accounts", () => ({
  listServiceAccounts: vi.fn(),
  getServiceAccount: vi.fn(),
  createServiceAccount: vi.fn(),
  createServiceAccountWithNewClient: vi.fn(),
  updateServiceAccountIdentity: vi.fn(async () => ({
    success: true,
    data: {},
  })),
  setServiceAccountAccess: vi.fn(),
  deleteServiceAccount: vi.fn(),
  setServiceAccountActive: vi.fn(),
}));
vi.mock("@/actions/roles", () => ({
  getRoleById: vi.fn(async () => ({ success: false, error: "x" })),
  getRoleByCode: vi.fn(),
}));

import { ServiceAccountAccess } from "@/features/service-accounts/components/service-account-access";
import { ServiceAccountDetail } from "@/features/service-accounts/components/service-account-detail";

const account = {
  id: "sa1",
  name: "Nightly Invoice ETL",
  description: "Exporta faturas",
  active: true,
  oauthClientId: "c1",
  clientId: "etl-runner-m2m",
  applicationCode: "INV",
  roleIds: [],
  roleCodes: [],
  permissionIds: [],
  permissionNames: [],
  createdAt: "2026-03-14T10:05:00Z",
};
const client = {
  id: "c1",
  clientId: "etl-runner-m2m",
  clientName: "ETL runner",
  active: true,
  grantTypes: ["client_credentials"],
  scopes: [],
  redirectUris: [],
};

function renderDetail(acc: Record<string, unknown> = account) {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Number.POSITIVE_INFINITY },
    },
  });
  qc.setQueryData(serviceAccountKeys.detail("sa1"), acc);
  qc.setQueryData(oauthClientKeys.detail("c1"), client);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  render(
    <ServiceAccountDetail id="sa1" main={<ServiceAccountAccess id="sa1" />} />,
    { wrapper },
  );
}

beforeEach(() => vi.clearAllMocks());

describe("ServiceAccountDetail", () => {
  it("shows the header and the linked client", () => {
    renderDetail();
    expect(
      screen.getByRole("heading", { level: 1, name: "Nightly Invoice ETL" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Ativa")).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: /etl-runner-m2m/ })[0],
    ).toHaveAttribute("href", "/settings/accounts/clients/c1");
    expect(
      screen.getByText("Fixo enquanto esta conta existir."),
    ).toBeInTheDocument();
    expect(screen.getByText("Herdada do cliente OAuth.")).toBeInTheDocument();
  });

  it("edits the identity in place", async () => {
    renderDetail();
    await userEvent.click(
      screen.getByRole("button", { name: "Editar identidade" }),
    );
    const name = screen.getByLabelText("Nome *");
    await userEvent.clear(name);
    await userEvent.type(name, "Renamed");
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() =>
      expect(updateServiceAccountIdentity).toHaveBeenCalledWith("sa1", {
        name: "Renamed",
        description: "Exporta faturas",
      }),
    );
  });

  it("disables activation, delete and identity save while an edit is pending", async () => {
    let finish: (v: { success: true; data: never }) => void = () => {};
    vi.mocked(updateServiceAccountIdentity).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    renderDetail();
    await userEvent.click(
      screen.getByRole("button", { name: "Editar identidade" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByRole("button", { name: "A guardar…" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Mais ações" }));
    expect(
      await screen.findByRole("menuitem", { name: "Desativar" }),
    ).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("menuitem", { name: "Eliminar" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await userEvent.keyboard("{Escape}");
    finish({ success: true, data: {} as never });
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "A guardar…" }),
      ).not.toBeInTheDocument(),
    );
    await userEvent.click(screen.getByRole("button", { name: "Mais ações" }));
    expect(
      await screen.findByRole("menuitem", { name: "Eliminar" }),
    ).not.toHaveAttribute("aria-disabled");
  });

  it("names the account and its client in the deactivate dialog (M16)", async () => {
    renderDetail();
    await userEvent.click(screen.getByRole("button", { name: "Mais ações" }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Desativar" }),
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: `Desativar ${account.name}?`,
    });
    expect(dialog).toHaveTextContent(
      "O sistema deixa de conseguir obter tokens com esta conta até a voltar a ativar. O cliente OAuth etl-runner-m2m também fica desativado.",
    );
  });

  it("has «Editar perfis» in the header, which opens M22, and no danger zone (board T17)", async () => {
    renderDetail();
    await userEvent.click(
      screen.getByRole("button", { name: "Editar perfis" }),
    );
    expect(
      await screen.findByRole("dialog", { name: /Atribuir perfis a/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Zona de perigo")).not.toBeInTheDocument();
  });

  it("labels the metrics in full", () => {
    renderDetail();
    expect(screen.getByText("Permissões via perfis")).toBeInTheDocument();
    expect(
      screen.getByTestId("effective-direct").previousElementSibling,
    ).toHaveTextContent("Permissões diretas");
    expect(screen.getByText("Total (sem repetidos)")).toBeInTheDocument();
  });

  it("says «Sem aplicação» when the account has none", () => {
    renderDetail({ ...account, applicationCode: undefined });
    // Header and identity card; plain text, not «Aplicação Sem aplicação» (board T17).
    expect(screen.getAllByText("Sem aplicação").length).toBeGreaterThanOrEqual(
      1,
    );
    expect(screen.queryByText(/Aplicação\s+Sem aplicação/)).toBeNull();
  });

  it("names the link to the client", () => {
    renderDetail();
    expect(screen.getByRole("link", { name: "Abrir cliente" })).toHaveAttribute(
      "href",
      "/settings/accounts/clients/c1",
    );
  });

  it("has one h1 and one way back", () => {
    renderDetail();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getAllByRole("link", { name: "Voltar a Contas de serviço" }),
    ).toHaveLength(1);
  });
});
