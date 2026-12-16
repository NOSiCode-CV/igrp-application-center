import type { ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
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

/** Board T14: the detail opens read-only; «Editar» shows the form. */
const edit = () =>
  userEvent.click(screen.getByRole("button", { name: "Editar" }));
const moreActions = () =>
  userEvent.click(screen.getByRole("button", { name: "Mais ações" }));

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
      screen.getByRole("button", { name: /Copiar ID do cliente/ }),
    ).toBeInTheDocument();
  });

  it("opens read-only with Configuração and the secret, and edits on Editar", async () => {
    renderWith([]);
    expect(screen.queryByLabelText(/^Nome/)).toBeNull();
    const config = screen.getByRole("region", { name: "Configuração" });
    expect(config).toHaveTextContent(
      "Credenciais do cliente (client credentials)",
    );
    expect(config).toHaveTextContent("api.read");
    expect(config).toHaveTextContent("Token de acesso 3 minutos");
    const secret = screen.getByRole("region", { name: "Segredo do cliente" });
    expect(secret).toHaveTextContent(
      "Guardado de forma segura; não pode voltar a ser visto.",
    );
    expect(within(secret).queryByRole("textbox")).toBeNull();

    await edit();
    expect(screen.getByLabelText(/^Nome/)).toHaveValue("Nightly ETL");
    expect(screen.queryByRole("region", { name: "Configuração" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByLabelText(/^Nome/)).toBeNull();
    expect(
      screen.getByRole("region", { name: "Configuração" }),
    ).toBeInTheDocument();
  });

  it("lists the redirect URIs of a confidential client", () => {
    renderWith([], {
      ...client,
      grantTypes: ["authorization_code", "refresh_token"],
      redirectUris: ["https://a.gov.cv/cb"],
    });
    expect(
      screen.getByRole("region", { name: "URIs de redirecionamento" }),
    ).toHaveTextContent("https://a.gov.cv/cb");
    expect(
      screen.getByRole("region", { name: "Configuração" }),
    ).toHaveTextContent(
      "Código de autorização (authorization code), token de atualização (refresh token)",
    );
  });

  it("names the client in the deactivate dialog, from the ⋯ menu", async () => {
    renderWith([]);
    await moreActions();
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Desativar" }),
    );
    expect(
      await screen.findByRole("alertdialog", {
        name: "Desativar Nightly ETL?",
      }),
    ).toBeInTheDocument();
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

  it("shows humanised TTLs while editing", async () => {
    renderWith([]);
    await edit();
    expect(screen.getByText("= 3 minutos")).toBeInTheDocument();
  });

  it("prefills redirect URIs, scopes and description from the client", async () => {
    renderWith([], {
      ...client,
      grantTypes: ["authorization_code"],
      redirectUris: ["https://a.gov.cv/cb"],
      scopes: ["openid", "email"],
      description: "Cliente de teste",
    });
    await edit();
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
    await edit();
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
    await edit();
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
    await edit();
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
    await edit();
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
    await edit();
    await userEvent.type(screen.getByLabelText(/^Nome/), "!");
    await screen.findByText("Alterações por guardar");
    await userEvent.click(screen.getByRole("link", { name: /Clientes OAuth/ }));
    expect(
      await screen.findByRole("alertdialog", { name: "Sair sem guardar?" }),
    ).toBeInTheDocument();
  });

  it("keeps a dirty edit when a refetch lands mid-edit (e.g. from a danger-zone mutation)", async () => {
    const qc = renderWith([]);
    await edit();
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
      expect(
        screen.getByRole("button", { name: "Ativar" }),
      ).toBeInTheDocument(),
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

  it("locks client_credentials and hides delete when a service account is linked", async () => {
    renderWith([
      { id: "sa1", name: "Nightly Invoice ETL", oauthClientId: "c1" },
    ]);
    await moreActions();
    expect(
      await screen.findByRole("menuitem", { name: "Desativar" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Eliminar" })).toBeNull();
    await userEvent.keyboard("{Escape}");
    await edit();
    expect(
      screen.getByRole("checkbox", { name: /client credentials/ }),
    ).toBeDisabled();
    // The SA inherits the client's application (spec §1): it cannot drift.
    expect(screen.getByRole("combobox", { name: "Aplicação" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(
      screen.getByText(
        "Fixa enquanto a conta de serviço «Nightly Invoice ETL» existir.",
      ),
    ).toBeInTheDocument();
  });

  it("offers «Rodar segredo» in the secret section, naming the linked account", async () => {
    renderWith([{ id: "sa1", name: "ETL batch", oauthClientId: "c1" }]);
    await userEvent.click(
      screen.getByRole("button", { name: "Rodar segredo" }),
    );
    expect(
      await screen.findByRole("alertdialog", {
        name: "Gerar um novo segredo para «Nightly ETL»?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "O segredo atual deixa de funcionar de imediato, também para a conta de serviço «ETL batch».",
      ),
    ).toBeInTheDocument();
  });

  it("fails safe while the service-account link is still loading", async () => {
    renderWith("loading");
    await moreActions();
    const deactivate = await screen.findByRole("menuitem", {
      name: /Desativar/,
    });
    expect(deactivate).toHaveAttribute("aria-disabled", "true");
    expect(deactivate).toHaveAccessibleDescription(
      "Não foi possível verificar se existe uma conta de serviço.",
    );
    expect(screen.queryByRole("menuitem", { name: "Eliminar" })).toBeNull();
    await userEvent.keyboard("{Escape}");
    await edit();
    expect(
      screen.getByRole("checkbox", { name: /client credentials/ }),
    ).toBeDisabled();
    expect(screen.getByRole("combobox", { name: "Aplicação" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("shows a back link and the record timestamps", async () => {
    renderWith([]);
    expect(
      screen.getByRole("link", { name: "Voltar a Clientes OAuth" }),
    ).toHaveAttribute("href", "/settings/accounts/clients");
    await edit();
    const record = screen.getByRole("region", { name: "Registo" });
    expect(record).toHaveTextContent("Criado em");
    expect(record).toHaveTextContent("2026");
    // updatedAt is absent on this client.
    expect(record).toHaveTextContent("—");
  });
});
