import type { ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createOAuthClient } from "@/actions/oauth-clients";

const { toast } = vi.hoisted(() => ({ toast: vi.fn() }));
vi.mock("@igrp/igrp-framework-react-design-system", async (orig) => ({
  ...(await orig<object>()),
  useIGRPToast: () => ({ igrpToast: toast }),
}));

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

vi.mock("@/actions/oauth-clients", () => ({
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
const APPS = { data: [{ id: 7, code: "INV", name: "Faturação" }] };
vi.mock("@/features/applications/use-applications", () => ({
  useApplications: () => APPS,
}));

import { OAuthClientCreate } from "@/features/oauth-clients/components/oauth-client-create";

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  render(<OAuthClientCreate />, { wrapper });
}

async function fillValidWebClient() {
  await userEvent.type(screen.getByLabelText(/^ID do cliente/), "my-invoice");
  await userEvent.type(screen.getByLabelText(/^Nome/), "Invoice App");
  await userEvent.type(
    screen.getByRole("textbox", { name: /URIs de redirecionamento/ }),
    "https://a.gov.cv/cb{Enter}",
  );
}

describe("OAuthClientCreate", () => {
  beforeEach(() => push.mockReset());

  it("hides redirect URIs when authorization_code is unticked", async () => {
    renderPage();
    expect(
      screen.getByRole("textbox", { name: /URIs de redirecionamento/ }),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("checkbox", { name: /authorization code/ }),
    );
    expect(
      screen.queryByRole("textbox", { name: /URIs de redirecionamento/ }),
    ).not.toBeInTheDocument();
  });

  it("adds a redirect URI on Enter and sends it with the form", async () => {
    vi.mocked(createOAuthClient).mockReturnValueOnce(new Promise(() => {}));
    renderPage();
    await fillValidWebClient();
    // DS IGRPTagInput renders its tags as a list.
    expect(
      screen
        .getAllByRole("listitem")
        .some((li) => li.textContent?.includes("https://a.gov.cv/cb")),
    ).toBe(true);
    await userEvent.click(
      screen.getByRole("button", { name: "Registar cliente" }),
    );
    await waitFor(() => expect(createOAuthClient).toHaveBeenCalled());
    expect(vi.mocked(createOAuthClient).mock.calls[0][0].redirectUris).toEqual([
      "https://a.gov.cv/cb",
    ]);
  });

  it("removes the last redirect URI on Backspace in an empty field", async () => {
    renderPage();
    const input = screen.getByRole("textbox", {
      name: /URIs de redirecionamento/,
    });
    await userEvent.type(input, "https://a.gov.cv/one{Enter}");
    await userEvent.type(input, "https://a.gov.cv/two{Enter}");
    expect(screen.getByText("https://a.gov.cv/two")).toBeInTheDocument();
    await userEvent.type(input, "{Backspace}");
    expect(screen.queryByText("https://a.gov.cv/two")).not.toBeInTheDocument();
    expect(screen.getByText("https://a.gov.cv/one")).toBeInTheDocument();
  });

  it("rejects a scope with spaces and does not add it", async () => {
    renderPage();
    const input = screen.getByRole("textbox", { name: /^Âmbitos/ });
    await userEvent.type(input, "openid email{Enter}");
    expect(
      await screen.findByText("Sem espaços. Prima Enter depois de cada valor."),
    ).toBeInTheDocument();
    expect(screen.queryByText("openid email")).not.toBeInTheDocument();
  });

  it("rejects a redirect URI with spaces and does not add it", async () => {
    renderPage();
    await userEvent.type(
      screen.getByRole("textbox", { name: /URIs de redirecionamento/ }),
      "https://a.gov.cv/a b{Enter}",
    );
    expect(
      await screen.findByText("Sem espaços. Prima Enter depois de cada valor."),
    ).toBeInTheDocument();
    expect(screen.queryByText("https://a.gov.cv/a b")).not.toBeInTheDocument();
  });

  it("adds the typed value on blur and splits a pasted list", async () => {
    renderPage();
    const scopes = screen.getByRole("textbox", { name: /^Âmbitos/ });
    await userEvent.type(scopes, "igrp.extra");
    await userEvent.tab();
    expect(screen.getByText("igrp.extra")).toBeInTheDocument();
    expect(scopes).toHaveValue("");
    const uris = screen.getByRole("textbox", {
      name: /URIs de redirecionamento/,
    });
    await userEvent.click(uris);
    await userEvent.paste("https://a.gov.cv/one\nhttps://a.gov.cv/two");
    expect(screen.getByText("https://a.gov.cv/one")).toBeInTheDocument();
    expect(screen.getByText("https://a.gov.cv/two")).toBeInTheDocument();
  });

  it("starts a machine client with igrp.api.read and sends it", async () => {
    vi.mocked(createOAuthClient).mockReturnValueOnce(new Promise(() => {}));
    renderPage();
    await userEvent.click(screen.getByRole("radio", { name: /Máquina/ }));
    expect(
      screen.getByRole("button", { name: "Remover igrp.api.read" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Remover openid" }),
    ).not.toBeInTheDocument();
    // Only one grant type is possible: nothing to choose.
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(
      screen.getByText(
        "Para clientes de máquina é o único tipo possível; não é preciso escolher.",
      ),
    ).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/^ID do cliente/), "svc");
    await userEvent.type(screen.getByLabelText(/^Nome/), "Svc");
    await userEvent.click(
      screen.getByRole("button", { name: "Registar cliente" }),
    );
    await waitFor(() => expect(createOAuthClient).toHaveBeenCalled());
    expect(vi.mocked(createOAuthClient).mock.calls.at(-1)?.[0]).toMatchObject({
      grantTypes: ["client_credentials"],
      scopes: ["igrp.api.read"],
      redirectUris: [],
    });
  });

  it("does not send a machine client without scopes", async () => {
    vi.mocked(createOAuthClient).mockClear();
    renderPage();
    await userEvent.type(screen.getByLabelText(/^ID do cliente/), "svc");
    await userEvent.type(screen.getByLabelText(/^Nome/), "Svc");
    await userEvent.click(screen.getByRole("radio", { name: /Máquina/ }));
    await userEvent.click(
      screen.getByRole("button", { name: "Remover igrp.api.read" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Registar cliente" }),
    );
    expect(
      await screen.findByText("Escolha pelo menos um âmbito."),
    ).toBeInTheDocument();
    expect(createOAuthClient).not.toHaveBeenCalled();
  });

  it("sums up the errors and moves focus to the summary", async () => {
    vi.mocked(createOAuthClient).mockClear();
    renderPage();
    await userEvent.click(
      screen.getByRole("button", { name: "Registar cliente" }),
    );
    const summary = await screen.findByText(
      "Corrija 3 campos para registar o cliente.",
    );
    expect(
      screen.getByText("Os erros estão junto de cada campo."),
    ).toBeInTheDocument();
    await waitFor(() => expect(summary.closest("[tabindex]")).toHaveFocus());
    expect(createOAuthClient).not.toHaveBeenCalled();
  });

  it("puts a 409 on the clientId field", async () => {
    vi.mocked(createOAuthClient).mockResolvedValueOnce({
      success: false,
      error: "Conflict",
      status: 409,
    });
    renderPage();
    await fillValidWebClient();
    await userEvent.click(
      screen.getByRole("button", { name: "Registar cliente" }),
    );
    expect(
      await screen.findByText(
        "Já existe um cliente com este ID. Use outro ID.",
      ),
    ).toBeInTheDocument();
  });

  it("puts each API field error on its field", async () => {
    vi.mocked(createOAuthClient).mockResolvedValueOnce({
      success: false,
      status: 400,
      error: "redirectUris: URI inválido",
      fieldSummary: "Erros de validação",
      fieldErrors: { redirectUris: "URI inválido" },
    });
    renderPage();
    await fillValidWebClient();
    await userEvent.click(
      screen.getByRole("button", { name: "Registar cliente" }),
    );
    expect(await screen.findByText("URI inválido")).toBeInTheDocument();
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ description: "Erros de validação" }),
    );
  });

  it("shows the full error when no field error matched a form field", async () => {
    toast.mockClear();
    vi.mocked(createOAuthClient).mockResolvedValueOnce({
      success: false,
      status: 400,
      error: "desconhecido: valor inválido",
      fieldSummary: "Erros de validação",
      fieldErrors: { desconhecido: "valor inválido" },
    });
    renderPage();
    await fillValidWebClient();
    await userEvent.click(
      screen.getByRole("button", { name: "Registar cliente" }),
    );
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({
          description: "desconhecido: valor inválido",
        }),
      ),
    );
  });

  it("shows the secret once and opens the client on «Já guardei o segredo»", async () => {
    vi.mocked(createOAuthClient).mockResolvedValueOnce({
      success: true,
      data: {
        id: "u1",
        clientId: "my-invoice",
        clientSecret: "s3cret",
        active: true,
        accessTokenTtl: 1,
        refreshTokenTtl: 1,
        authorizationCodeTtl: 1,
        scopes: [],
        redirectUris: [],
        grantTypes: [],
      },
    });
    renderPage();
    await fillValidWebClient();
    await userEvent.click(
      screen.getByRole("button", { name: "Registar cliente" }),
    );

    expect(
      await screen.findByRole("heading", {
        name: "Guarde o segredo do cliente",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("ID do cliente")).toBeInTheDocument();
    // Hidden by default, so it does not show in a screen share.
    expect(screen.getByLabelText("Segredo do cliente")).toHaveAttribute(
      "type",
      "password",
    );
    expect(push).not.toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole("button", { name: "Já guardei o segredo" }),
    );
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/settings/accounts/clients/u1"),
    );
  });

  it("warns before unloading until the secret is confirmed", async () => {
    vi.mocked(createOAuthClient).mockResolvedValueOnce({
      success: true,
      data: {
        id: "u1",
        clientId: "my-invoice",
        clientSecret: "s3cret",
        active: true,
        accessTokenTtl: 1,
        refreshTokenTtl: 1,
        authorizationCodeTtl: 1,
        scopes: [],
        redirectUris: [],
        grantTypes: [],
      },
    });
    renderPage();
    await fillValidWebClient();
    await userEvent.click(
      screen.getByRole("button", { name: "Registar cliente" }),
    );
    await screen.findByText("Guarde o segredo do cliente");

    const unload = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(unload()).toBe(true);
    await userEvent.click(
      screen.getByRole("button", { name: "Já guardei o segredo" }),
    );
    await waitFor(() => expect(unload()).toBe(false));
  });

  it("cancels straight to the list while only the defaults are set", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(push).toHaveBeenCalledWith("/settings/accounts/clients");
  });

  it("asks before cancelling once a field is filled", async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText(/^Nome/), "Invoice App");
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    const dialog = await screen.findByRole("alertdialog", {
      name: "Sair sem guardar?",
    });
    expect(dialog).toHaveTextContent(
      "Os dados que preencheu ainda não foram guardados. Se sair agora, vai perdê-los.",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Continuar a editar" }),
    );
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^Nome/)).toHaveValue("Invoice App");
    expect(push).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    await userEvent.click(
      await screen.findByRole("button", { name: "Sair sem guardar" }),
    );
    expect(push).toHaveBeenCalledWith("/settings/accounts/clients");
  });

  it("cannot be cancelled while the registration is in flight", async () => {
    vi.mocked(createOAuthClient).mockReturnValueOnce(new Promise(() => {}));
    renderPage();
    await fillValidWebClient();
    await userEvent.click(
      screen.getByRole("button", { name: "Registar cliente" }),
    );
    const pending = await screen.findByRole("button", { name: "A registar…" });
    expect(pending).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(push).not.toHaveBeenCalled();
  });

  it("names the page «Registar cliente OAuth»", () => {
    renderPage();
    expect(
      screen.getByRole("heading", { name: "Registar cliente OAuth" }),
    ).toBeInTheDocument();
  });

  it("says so when the server returns no secret, and still leads to the details", async () => {
    vi.mocked(createOAuthClient).mockResolvedValueOnce({
      success: true,
      data: {
        id: "u1",
        clientId: "my-invoice",
        active: true,
        accessTokenTtl: 1,
        refreshTokenTtl: 1,
        authorizationCodeTtl: 1,
        scopes: [],
        redirectUris: [],
        grantTypes: [],
      },
    });
    renderPage();
    await fillValidWebClient();
    await userEvent.click(
      screen.getByRole("button", { name: "Registar cliente" }),
    );

    expect(
      await screen.findByText(
        /mas o servidor não devolveu o segredo\. Gere um novo segredo nos detalhes/,
      ),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Abrir cliente" }),
    );
    expect(push).toHaveBeenCalledWith("/settings/accounts/clients/u1");
  });

  it("links the grant-type error to the group", async () => {
    renderPage();
    await userEvent.click(
      screen.getByRole("checkbox", { name: /authorization code/ }),
    );
    await userEvent.click(
      screen.getByRole("checkbox", { name: /refresh token/ }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Registar cliente" }),
    );

    const message = await screen.findByText(
      "Escolha pelo menos um tipo de concessão.",
    );
    const group = screen.getByRole("group", {
      name: "Tipo de concessão (grant type)",
    });
    expect(group).toHaveAttribute("aria-invalid", "true");
    expect(group.getAttribute("aria-describedby")).toContain(message.id);
  });

  it("scope defaults follow the client type while untouched", async () => {
    renderPage();
    expect(
      screen.getByRole("button", { name: "Remover openid" }),
    ).toBeInTheDocument();

    // Machine client: the web defaults give way to the read-only scope.
    await userEvent.click(screen.getByRole("radio", { name: /Máquina/ }));
    expect(
      screen.queryByRole("button", { name: "Remover openid" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remover igrp.api.read" }),
    ).toBeInTheDocument();

    // Back to confidential: the web defaults return.
    await userEvent.click(screen.getByRole("radio", { name: /Confidencial/ }));
    for (const scope of ["openid", "email", "profile"]) {
      expect(
        screen.getByRole("button", { name: `Remover ${scope}` }),
      ).toBeInTheDocument();
    }
  });

  it("leaves scopes the admin edited alone", async () => {
    renderPage();
    await userEvent.click(
      screen.getByRole("button", { name: "Remover profile" }),
    );
    await userEvent.click(screen.getByRole("radio", { name: /Máquina/ }));
    expect(
      screen.getByRole("button", { name: "Remover openid" }),
    ).toBeInTheDocument();
  });

  it("marks the redirect URIs field invalid when none is provided", async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText(/^ID do cliente/), "my-invoice");
    await userEvent.type(screen.getByLabelText(/^Nome/), "Invoice App");
    await userEvent.click(
      screen.getByRole("button", { name: "Registar cliente" }),
    );

    const message = await screen.findByText(
      "Adicione pelo menos um URI de redirecionamento.",
    );
    const redirectInput = screen.getByRole("textbox", {
      name: /URIs de redirecionamento/,
    });
    expect(redirectInput).toHaveAttribute("aria-invalid", "true");
    expect(redirectInput.getAttribute("aria-describedby")).toContain(
      message.id,
    );
  });

  describe("after registering with a secret", () => {
    const SECRET_OK = {
      success: true as const,
      data: {
        id: "u1",
        clientId: "my-invoice",
        clientSecret: "s3cret",
        active: true,
        accessTokenTtl: 1,
        refreshTokenTtl: 1,
        authorizationCodeTtl: 1,
        scopes: [],
        redirectUris: [],
        grantTypes: [],
      },
    };
    async function registerWithSecret() {
      vi.mocked(createOAuthClient).mockResolvedValueOnce(SECRET_OK);
      const qc = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });
      render(
        <QueryClientProvider client={qc}>
          <a href="/settings">Definições</a>
          <OAuthClientCreate />
        </QueryClientProvider>,
      );
      await fillValidWebClient();
      await userEvent.click(
        screen.getByRole("button", { name: "Registar cliente" }),
      );
      await screen.findByText("Guarde o segredo do cliente");
      return qc;
    }

    it("asks before an in-app link leaves the new secret", async () => {
      await registerWithSecret();
      await userEvent.click(screen.getByRole("link", { name: "Definições" }));
      const dialog = await screen.findByRole("alertdialog", {
        name: "Sair sem guardar?",
      });
      expect(dialog).toHaveTextContent(
        "O segredo de «my-invoice» não volta a ser mostrado. Se não o guardou, terá de gerar outro nos detalhes do cliente.",
      );
      expect(push).not.toHaveBeenCalled();
      await userEvent.click(
        screen.getByRole("button", { name: "Continuar a editar" }),
      );
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
      expect(screen.getByDisplayValue(/^•+$|s3cret/)).toBeInTheDocument();
    });

    it("keeps one h1 and asks before its back link leaves the new secret", async () => {
      await registerWithSecret();
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(
        screen.getByRole("heading", {
          level: 2,
          name: "Guarde o segredo do cliente",
        }),
      ).toBeInTheDocument();
      await userEvent.click(
        screen.getByRole("link", { name: "Voltar a Clientes OAuth" }),
      );
      expect(
        await screen.findByRole("alertdialog", { name: "Sair sem guardar?" }),
      ).toBeInTheDocument();
      expect(push).not.toHaveBeenCalled();
    });

    it("moves focus to the result title", async () => {
      await registerWithSecret();
      expect(
        screen.getByRole("heading", { name: "Guarde o segredo do cliente" }),
      ).toHaveFocus();
    });

    it("keeps the secret out of the query cache", async () => {
      const qc = await registerWithSecret();
      for (const q of qc.getQueryCache().getAll()) {
        expect(JSON.stringify(q.state.data ?? null)).not.toContain("s3cret");
      }
    });
  });
});
