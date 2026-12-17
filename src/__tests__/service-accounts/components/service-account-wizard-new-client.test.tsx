import type { ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import {
  createServiceAccount,
  createServiceAccountWithNewClient,
} from "@/actions/service-accounts";
import { oauthClientKeys } from "@/features/oauth-clients/query-keys";
import { serviceAccountKeys } from "@/features/service-accounts/query-keys";

// Radix Select needs pointer-event polyfills jsdom doesn't implement.
beforeAll(() => {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.scrollIntoView = vi.fn();
});

const toast = vi.fn();
vi.mock("@igrp/igrp-framework-react-design-system", async (orig) => ({
  ...(await orig<typeof import("@igrp/igrp-framework-react-design-system")>()),
  useIGRPToast: () => ({ igrpToast: toast }),
}));
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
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
  createServiceAccount: vi.fn(async () => ({
    success: true,
    data: { id: "sa-new" },
  })),
  createServiceAccountWithNewClient: vi.fn(),
  updateServiceAccountIdentity: vi.fn(),
  setServiceAccountAccess: vi.fn(),
  deleteServiceAccount: vi.fn(),
  setServiceAccountActive: vi.fn(),
}));
vi.mock("@/actions/roles", () => ({
  getRoleById: vi.fn(),
  getRoleByCode: vi.fn(),
}));
const APPS = { data: [{ id: 7, code: "INV", name: "Faturação" }] };
vi.mock("@/features/applications/use-applications", () => ({
  useApplications: () => APPS,
}));
const DEPTS = { data: [], isLoading: false, error: null };
const EMPTY = { data: [], isLoading: false, isError: false };
vi.mock("@/features/departments/use-departments", () => ({
  useDepartments: () => DEPTS,
  useRoles: () => EMPTY,
  useDepartmentPermissions: () => EMPTY,
}));

import { ServiceAccountWizard } from "@/features/service-accounts/components/wizard/service-account-wizard";

const clients = [
  {
    id: "c1",
    clientId: "etl-runner-m2m",
    clientName: "ETL",
    applicationCode: "INV",
    grantTypes: ["client_credentials"],
  },
  { id: "c2", clientId: "taken", grantTypes: ["client_credentials"] },
];

function renderWizard(initialOAuthClientId?: string) {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Number.POSITIVE_INFINITY },
    },
  });
  qc.setQueryData(oauthClientKeys.list(), clients);
  qc.setQueryData(serviceAccountKeys.list(), [
    { id: "x", oauthClientId: "c2" },
  ]);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  render(
    <>
      <a href="/settings">Definições</a>
      <ServiceAccountWizard initialOAuthClientId={initialOAuthClientId} />
    </>,
    { wrapper },
  );
  return qc;
}

beforeEach(() => vi.clearAllMocks());

async function fillNewClientAndIdentity({ inactive = false } = {}) {
  const qc = renderWizard();
  // Step 1, «Dados da conta».
  await userEvent.type(screen.getByLabelText("Nome *"), "Nightly Invoice ETL");
  if (inactive) {
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Ativa na criação" }),
    );
  }
  await userEvent.click(screen.getByRole("button", { name: "Continuar" }));
  // Step 2, «Cliente OAuth»: a new machine client.
  await userEvent.click(
    screen.getByRole("radio", { name: "Registar um novo cliente" }),
  );
  await userEvent.type(
    screen.getByLabelText(/ID do cliente/),
    "nightly-etl-m2m",
  );
  await userEvent.type(screen.getByLabelText("Nome *"), "Nightly ETL client");
  await userEvent.click(screen.getByRole("button", { name: "Continuar" }));
  return qc;
}

const cachedMutationData = (qc: QueryClient) =>
  JSON.stringify(
    qc
      .getMutationCache()
      .getAll()
      .map((m) => m.state.data),
  );

describe("ServiceAccountWizard — new client", () => {
  it("locks grant types to client_credentials and starts with igrp.api.read", async () => {
    renderWizard();
    await userEvent.type(screen.getByLabelText("Nome *"), "Nightly");
    await userEvent.click(screen.getByRole("button", { name: "Continuar" }));
    await userEvent.click(
      screen.getByRole("radio", { name: "Registar um novo cliente" }),
    );
    expect(
      screen.getByText(
        "Para clientes de máquina é o único tipo possível; não é preciso escolher.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: /^Âmbito inicial/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remover igrp.api.read" }),
    ).toBeInTheDocument();
  });

  it("sends igrp.api.read as the new client's scope", async () => {
    vi.mocked(createServiceAccountWithNewClient).mockReturnValueOnce(
      new Promise(() => {}),
    );
    await fillNewClientAndIdentity();
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await waitFor(() =>
      expect(createServiceAccountWithNewClient).toHaveBeenCalledWith(
        expect.objectContaining({
          grantTypes: ["client_credentials"],
          scopes: ["igrp.api.read"],
        }),
        expect.anything(),
      ),
    );
  });

  it("creates both, then shows the secret once before going to the account", async () => {
    vi.mocked(createServiceAccountWithNewClient).mockResolvedValueOnce({
      success: true,
      data: {
        client: {
          id: "c9",
          clientId: "nightly-etl-m2m",
          clientSecret: "s3cret",
        } as never,
        account: { id: "sa9", name: "Nightly Invoice ETL" } as never,
      },
    });
    const qc = await fillNewClientAndIdentity();
    expect(
      screen.getByText(/O segredo do novo cliente é mostrado uma única vez/),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    // Board M15: the secret first, with one explicit «Já guardei o segredo».
    const saved = await screen.findByRole("button", {
      name: "Já guardei o segredo",
    });
    expect(
      screen.queryByRole("button", { name: "Ver conta de serviço" }),
    ).not.toBeInTheDocument();
    // The secret lives only in component state, not the MutationCache.
    expect(cachedMutationData(qc)).not.toContain("s3cret");
    await userEvent.click(saved);
    expect(
      screen.getByRole("heading", { name: "Conta de serviço criada" }),
    ).toHaveFocus();
    await userEvent.click(
      screen.getByRole("button", { name: "Ver conta de serviço" }),
    );
    expect(push).toHaveBeenCalledWith("/settings/accounts/services/sa9");
  });

  describe("on the result step", () => {
    async function createWithSecret() {
      vi.mocked(createServiceAccountWithNewClient).mockResolvedValueOnce({
        success: true,
        data: {
          client: {
            id: "c9",
            clientId: "nightly-etl-m2m",
            clientSecret: "s3cret",
          } as never,
          account: { id: "sa9", name: "Nightly Invoice ETL" } as never,
        },
      });
      const qc = await fillNewClientAndIdentity();
      await userEvent.click(
        screen.getByRole("button", { name: "Criar conta" }),
      );
      await screen.findByRole("button", { name: "Já guardei o segredo" });
      return qc;
    }

    it("drops the wizard footer once a client has been registered", async () => {
      await fillNewClientAndIdentity();
      expect(
        screen.getByRole("button", { name: "Cancelar" }),
      ).toBeInTheDocument();
      vi.mocked(createServiceAccountWithNewClient).mockResolvedValueOnce({
        success: true,
        data: {
          client: { id: "c9", clientSecret: "s3cret" } as never,
          account: { id: "sa9" } as never,
        },
      });
      await userEvent.click(
        screen.getByRole("button", { name: "Criar conta" }),
      );
      await screen.findByRole("button", { name: "Já guardei o segredo" });
      expect(
        screen.queryByRole("button", { name: "Cancelar" }),
      ).not.toBeInTheDocument();
    });

    it("asks before an in-app link leaves the new secret", async () => {
      vi.mocked(createServiceAccountWithNewClient).mockResolvedValueOnce({
        success: true,
        data: {
          client: {
            id: "c9",
            clientId: "nightly-etl-m2m",
            clientSecret: "s3cret",
          } as never,
          account: { id: "sa9" } as never,
        },
      });
      await fillNewClientAndIdentity();
      await userEvent.click(
        screen.getByRole("button", { name: "Criar conta" }),
      );
      await screen.findByRole("button", { name: "Já guardei o segredo" });
      await userEvent.click(screen.getByRole("link", { name: "Definições" }));
      const dialog = await screen.findByRole("alertdialog", {
        name: "Sair sem guardar?",
      });
      expect(dialog).toHaveTextContent(
        "O segredo de «nightly-etl-m2m» não volta a ser mostrado. Se não o guardou, terá de gerar outro nos detalhes do cliente.",
      );
      expect(push).not.toHaveBeenCalled();
    });

    it("keeps one h1 and asks before its back link leaves the new secret", async () => {
      await createWithSecret();
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(
        screen.getByRole("heading", {
          level: 2,
          name: "Guarde o segredo do cliente",
        }),
      ).toBeInTheDocument();
      await userEvent.click(
        screen.getByRole("link", { name: "Voltar a Contas de serviço" }),
      );
      expect(
        await screen.findByRole("alertdialog", { name: "Sair sem guardar?" }),
      ).toBeInTheDocument();
      expect(push).not.toHaveBeenCalled();
    });

    it("moves focus to the result title and keeps the secret out of the query cache", async () => {
      const qc = await createWithSecret();
      expect(
        screen.getByRole("heading", { name: "Guarde o segredo do cliente" }),
      ).toHaveFocus();
      for (const q of qc.getQueryCache().getAll()) {
        expect(JSON.stringify(q.state.data ?? null)).not.toContain("s3cret");
      }
    });
  });

  it("still shows the secret when the account step fails, and retries on that client", async () => {
    vi.mocked(createServiceAccountWithNewClient).mockResolvedValueOnce({
      success: false,
      failedStep: "serviceAccount",
      error: "Boom",
      client: {
        id: "c9",
        clientId: "nightly-etl-m2m",
        clientSecret: "s3cret",
      } as never,
    });
    vi.mocked(createServiceAccount).mockResolvedValueOnce({
      success: true,
      data: { id: "sa9" } as never,
    });
    const qc = await fillNewClientAndIdentity();
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    expect(await screen.findByLabelText("Segredo do cliente")).toHaveValue(
      "s3cret",
    );
    expect(cachedMutationData(qc)).not.toContain("s3cret");
    expect(
      screen.getByText(/A conta de serviço não foi criada/),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Tentar criar a conta novamente" }),
    );
    await waitFor(() =>
      expect(createServiceAccount).toHaveBeenCalledWith(
        expect.objectContaining({
          oauthClientId: "c9",
          name: "Nightly Invoice ETL",
        }),
      ),
    );
    // The secret is still on screen until «Já guardei o segredo».
    const saved = await screen.findByRole("button", {
      name: "Já guardei o segredo",
    });
    expect(screen.getByLabelText("Segredo do cliente")).toHaveValue("s3cret");
    expect(
      screen.queryByRole("button", { name: "Ver conta de serviço" }),
    ).not.toBeInTheDocument();
    await userEvent.click(saved);
    expect(
      screen.getByRole("button", { name: "Ver conta de serviço" }),
    ).toBeEnabled();
  });

  it("creates the client and the account inactive when Ativa is unticked", async () => {
    vi.mocked(createServiceAccountWithNewClient).mockResolvedValueOnce({
      success: true,
      data: {
        client: { id: "c9", clientSecret: "s3cret" } as never,
        account: { id: "sa9" } as never,
      },
    });
    await fillNewClientAndIdentity({ inactive: true });
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await waitFor(() =>
      expect(createServiceAccountWithNewClient).toHaveBeenCalledWith(
        expect.objectContaining({ active: false }),
        expect.objectContaining({ active: false }),
      ),
    );
  });

  it("retries with the created client's active state", async () => {
    vi.mocked(createServiceAccountWithNewClient).mockResolvedValueOnce({
      success: false,
      failedStep: "serviceAccount",
      error: "Boom",
      client: { id: "c9", active: false, clientSecret: "s3cret" } as never,
    });
    await fillNewClientAndIdentity({ inactive: true });
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await userEvent.click(
      await screen.findByRole("button", {
        name: "Tentar criar a conta novamente",
      }),
    );
    await waitFor(() =>
      expect(createServiceAccount).toHaveBeenCalledWith(
        expect.objectContaining({ oauthClientId: "c9", active: false }),
      ),
    );
  });

  it("toasts when registering throws", async () => {
    vi.mocked(createServiceAccountWithNewClient).mockRejectedValueOnce(
      new Error("Rede indisponível"),
    );
    await fillNewClientAndIdentity();
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith({
        id: "service-accounts.create",
        type: "error",
        title: "Não foi possível criar a conta",
        description: "Rede indisponível",
      }),
    );
  });

  it("sends a duplicate client ID back to step 2 with a field error", async () => {
    vi.mocked(createServiceAccountWithNewClient).mockResolvedValueOnce({
      success: false,
      failedStep: "client",
      status: 409,
      error: "Conflict",
    });
    await fillNewClientAndIdentity();
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    expect(
      await screen.findByText(
        "Já existe um cliente com este ID. Use outro ID.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/ID do cliente/)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await waitFor(() =>
      expect(screen.getByLabelText(/ID do cliente/)).toHaveFocus(),
    );
  });

  it("sends API field errors back to step 2, on their field", async () => {
    vi.mocked(createServiceAccountWithNewClient).mockResolvedValueOnce({
      success: false,
      failedStep: "client",
      status: 400,
      error: "clientName: demasiado longo",
      fieldSummary: "Erros de validação",
      fieldErrors: { clientName: "demasiado longo" },
    });
    await fillNewClientAndIdentity();
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    expect(await screen.findByText("demasiado longo")).toBeInTheDocument();
    const name = screen.getByLabelText("Nome *");
    expect(name).toHaveValue("Nightly ETL client");
    expect(name).toHaveAttribute("aria-invalid", "true");
    await waitFor(() => expect(name).toHaveFocus());
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ description: "Erros de validação" }),
    );
  });

  it("has one h1 and one way back", () => {
    renderWizard();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Criar conta de serviço" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Voltar a Contas de serviço" }),
    ).toHaveAttribute("href", "/settings/accounts/services");
  });
});
