import type { ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getOAuthClient, updateOAuthClient } from "@/actions/oauth-clients";
import { listServiceAccounts } from "@/actions/service-accounts";
import { oauthClientKeys } from "@/features/oauth-clients/query-keys";
import { serviceAccountKeys } from "@/features/service-accounts/query-keys";

const { toast } = vi.hoisted(() => ({ toast: vi.fn() }));
vi.mock("@igrp/igrp-framework-react-design-system", async (orig) => ({
  ...(await orig<object>()),
  useIGRPToast: () => ({ igrpToast: toast }),
}));

vi.mock("@/actions/oauth-clients", () => ({
  listOAuthClients: vi.fn(),
  getOAuthClient: vi.fn(),
  createOAuthClient: vi.fn(),
  updateOAuthClient: vi.fn(async () => ({ success: true, data: {} })),
  deleteOAuthClient: vi.fn(),
  rotateOAuthClientSecret: vi.fn(),
  setOAuthClientActive: vi.fn(),
}));
vi.mock("@/actions/service-accounts", () => ({
  listServiceAccounts: vi.fn(),
  setServiceAccountActive: vi.fn(),
}));
const APPS = { data: [] };
vi.mock("@/features/applications/use-applications", () => ({
  useApplications: () => APPS,
}));

import { OAuthClientDetail } from "@/features/oauth-clients/components/oauth-client-detail";

const client = {
  id: "c1",
  clientId: "etl-runner-m2m",
  clientName: "Nightly ETL",
  active: true,
  requirePkce: true,
  accessTokenTtl: 180,
  refreshTokenTtl: 86400,
  authorizationCodeTtl: 60,
  scopes: ["api.read"],
  redirectUris: [],
  postLogoutRedirectUris: ["https://keep.me/"],
  grantTypes: ["client_credentials"],
  createdAt: "2026-03-14T10:05:00Z",
};

/** `accounts: "loading"` leaves the SA list query pending (link state unknown). */
function renderWith(
  accounts: unknown[] | "loading",
  data: Record<string, unknown> = client,
) {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Number.POSITIVE_INFINITY },
    },
  });
  qc.setQueryData(oauthClientKeys.detail("c1"), data);
  if (accounts === "loading") {
    vi.mocked(listServiceAccounts).mockReturnValue(new Promise(() => {}));
  } else {
    qc.setQueryData(serviceAccountKeys.list(), accounts);
  }
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  render(<OAuthClientDetail id="c1" />, { wrapper });
  return qc;
}

beforeEach(() => vi.clearAllMocks());
// A dirty page's leave guard undoes its history trap with an async back() on
// unmount; let it land so the next test's guard does not read it as a user Back.
// shortcut: a fixed 50 ms covers jsdom's async back(), wait on the popstate instead if a slower runner flakes.
afterEach(async () => {
  cleanup();
  await new Promise((r) => setTimeout(r, 50));
});

describe("OAuthClientDetail", () => {
  it("shows the client ID once, in the header, with a copy button", () => {
    renderWith([]);
    expect(screen.getAllByText("etl-runner-m2m")).toHaveLength(1);
    expect(
      screen.getByRole("button", { name: /Copiar Client ID/ }),
    ).toBeInTheDocument();
  });

  it("describes the secret as text, not as a field", () => {
    renderWith([]);
    expect(screen.getAllByRole("term").map((t) => t.textContent)).toContain(
      "Client secret",
    );
    expect(screen.queryByRole("textbox", { name: "Client secret" })).toBeNull();
  });

  it("names the client in the deactivate row of the danger zone", () => {
    renderWith([]);
    expect(screen.getByText("Desativar Nightly ETL?")).toBeInTheDocument();
  });

  it("has one h1 and one way back", () => {
    renderWith([]);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getAllByRole("link", { name: /Voltar|Clientes OAuth/ }),
    ).toHaveLength(1);
  });

  it("names the page while the client loads, never an empty h1", () => {
    vi.mocked(getOAuthClient).mockReturnValueOnce(new Promise(() => {}));
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={qc}>
        <OAuthClientDetail id="c1" />
      </QueryClientProvider>,
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Cliente OAuth" }),
    ).toBeInTheDocument();
  });

  it("shows humanised TTLs and the locked secret", () => {
    renderWith([]);
    expect(screen.getByText("= 3 minutos")).toBeInTheDocument();
    expect(
      screen.getByText(/Mostrado apenas uma vez, ao registar/),
    ).toBeInTheDocument();
  });

  it("prefills redirect URIs, scopes and description from the client", () => {
    renderWith([], {
      ...client,
      grantTypes: ["authorization_code"],
      redirectUris: ["https://a.gov.cv/cb"],
      scopes: ["openid", "email"],
      description: "Cliente de teste",
    });
    const tags = screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(tags.join("|")).toContain("https://a.gov.cv/cb");
    expect(tags.join("|")).toContain("openid");
    expect(tags.join("|")).toContain("email");
    expect(screen.getByLabelText(/^Descrição/)).toHaveValue("Cliente de teste");
  });

  it.each([
    ["scopes", { scopes: ["openid email"] }],
    [
      "redirect URIs",
      {
        grantTypes: ["authorization_code"],
        redirectUris: ["https://a.gov.cv/a b"],
      },
    ],
  ])("blocks saving stored %s with spaces and says why", async (_n, patch) => {
    renderWith([], { ...client, ...patch });
    const name = screen.getByLabelText(/^Nome/);
    await userEvent.clear(name);
    await userEvent.type(name, "Renamed");
    await userEvent.click(
      await screen.findByRole("button", { name: "Guardar alterações" }),
    );
    expect(
      await screen.findByText("Sem espaços. Prima Enter depois de cada valor."),
    ).toBeInTheDocument();
    expect(updateOAuthClient).not.toHaveBeenCalled();
  });

  it("shows the save bar only when dirty, and saves the full request", async () => {
    vi.mocked(updateOAuthClient).mockResolvedValueOnce({
      success: true,
      data: { ...client, clientName: "Renamed" },
    });
    renderWith([]);
    expect(
      screen.queryByText("Alterações por guardar"),
    ).not.toBeInTheDocument();
    const name = screen.getByLabelText(/^Nome/);
    await userEvent.clear(name);
    await userEvent.type(name, "Renamed");
    await userEvent.click(
      await screen.findByRole("button", { name: "Guardar alterações" }),
    );
    expect(updateOAuthClient).toHaveBeenCalledWith(
      "c1",
      expect.objectContaining({
        clientId: "etl-runner-m2m",
        clientName: "Renamed",
        requirePkce: true,
        postLogoutRedirectUris: ["https://keep.me/"],
      }),
    );
    // The save resets the form from the response, so the bar disappears
    // immediately — it does not wait on the invalidated query to refetch.
    await waitFor(() =>
      expect(
        screen.queryByText("Alterações por guardar"),
      ).not.toBeInTheDocument(),
    );
  });

  it("puts API field errors on their field and toasts the summary", async () => {
    vi.mocked(updateOAuthClient).mockResolvedValueOnce({
      success: false,
      status: 400,
      error: "clientName: demasiado longo",
      fieldSummary: "Erros de validação",
      fieldErrors: { clientName: "demasiado longo" },
    });
    renderWith([]);
    await userEvent.type(screen.getByLabelText(/^Nome/), "!");
    await userEvent.click(
      await screen.findByRole("button", { name: "Guardar alterações" }),
    );
    expect(await screen.findByText("demasiado longo")).toBeInTheDocument();
    expect(screen.getByLabelText(/^Nome/)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "error",
        description: "Erros de validação",
      }),
    );
  });

  it("toasts the full error when no field error matches a form field", async () => {
    vi.mocked(updateOAuthClient).mockResolvedValueOnce({
      success: false,
      status: 400,
      error: "desconhecido: valor inválido",
      fieldSummary: "Erros de validação",
      fieldErrors: { desconhecido: "valor inválido" },
    });
    renderWith([]);
    await userEvent.type(screen.getByLabelText(/^Nome/), "!");
    await userEvent.click(
      await screen.findByRole("button", { name: "Guardar alterações" }),
    );
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "error",
          description: "desconhecido: valor inválido",
        }),
      ),
    );
  });

  it("asks before an in-app link leaves unsaved edits", async () => {
    renderWith([]);
    await userEvent.type(screen.getByLabelText(/^Nome/), "!");
    await screen.findByText("Alterações por guardar");
    await userEvent.click(screen.getByRole("link", { name: /Clientes OAuth/ }));
    expect(
      await screen.findByRole("alertdialog", { name: "Sair sem guardar?" }),
    ).toBeInTheDocument();
  });

  it("keeps a dirty edit when a refetch lands mid-edit (e.g. from a danger-zone mutation)", async () => {
    const qc = renderWith([]);
    const name = screen.getByLabelText(/^Nome/);
    await userEvent.clear(name);
    await userEvent.type(name, "Renamed while editing");
    expect(
      await screen.findByText("Alterações por guardar"),
    ).toBeInTheDocument();

    // Simulate a background refetch triggered by an unrelated mutation
    // (every mutation invalidates ["oauth-clients"], including this detail
    // query) while the name field is still dirty.
    await act(async () => {
      qc.setQueryData(oauthClientKeys.detail("c1"), {
        ...client,
        active: false,
      });
    });

    await waitFor(() =>
      expect(screen.getByText("Ativar cliente")).toBeInTheDocument(),
    );
    expect(screen.getByLabelText(/^Nome/)).toHaveValue("Renamed while editing");
    expect(screen.getByText("Alterações por guardar")).toBeInTheDocument();

    // Saving now must not undo the deactivation that landed mid-edit.
    vi.mocked(updateOAuthClient).mockResolvedValueOnce({
      success: true,
      data: { ...client, clientName: "Renamed while editing", active: false },
    });
    await userEvent.click(
      screen.getByRole("button", { name: "Guardar alterações" }),
    );
    await waitFor(() =>
      expect(updateOAuthClient).toHaveBeenCalledWith(
        "c1",
        expect.objectContaining({
          clientName: "Renamed while editing",
          active: false,
        }),
      ),
    );
  });

  it("locks client_credentials and blocks delete when a service account is linked", () => {
    renderWith([
      { id: "sa1", name: "Nightly Invoice ETL", oauthClientId: "c1" },
    ]);
    expect(
      screen.getByRole("checkbox", { name: /client_credentials/ }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Eliminar" })).toBeDisabled();
    expect(
      screen.getByText(
        /Remova primeiro a conta de serviço «Nightly Invoice ETL»/,
      ),
    ).toBeInTheDocument();
    // The SA inherits the client's application (spec §1): it cannot drift.
    expect(screen.getByRole("combobox", { name: "Aplicação" })).toBeDisabled();
    expect(
      screen.getByText(
        "Fixa enquanto a conta de serviço «Nightly Invoice ETL» existir.",
      ),
    ).toBeInTheDocument();
  });

  it("offers secret rotation in the danger zone, naming the linked account", async () => {
    renderWith([{ id: "sa1", name: "ETL batch", oauthClientId: "c1" }]);
    await userEvent.click(
      screen.getByRole("button", { name: "Gerar novo segredo" }),
    );
    expect(
      await screen.findByRole("alertdialog", { name: "Gerar novo segredo" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Também deixa de funcionar para a conta de serviço ETL batch/,
      ),
    ).toBeInTheDocument();
  });

  it("fails safe while the service-account link is still loading", () => {
    renderWith("loading");
    expect(screen.getByRole("button", { name: "Eliminar" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Desativar" })).toBeDisabled();
    expect(
      screen.getAllByText(
        "Não foi possível verificar se existe uma conta de serviço.",
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByRole("checkbox", { name: /client_credentials/ }),
    ).toBeDisabled();
    expect(screen.getByRole("combobox", { name: "Aplicação" })).toBeDisabled();
  });

  it("shows a back link and the record timestamps", () => {
    renderWith([]);
    expect(
      screen.getByRole("link", { name: /Clientes OAuth/ }),
    ).toHaveAttribute("href", "/settings/accounts/clients");
    const record = screen.getByRole("region", { name: "Registo" });
    expect(record).toHaveTextContent("Criado em");
    expect(record).toHaveTextContent("2026");
    // updatedAt is absent on this client.
    expect(record).toHaveTextContent("—");
  });
});
