import type { ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { listOAuthClients } from "@/actions/oauth-clients";
import { createServiceAccount } from "@/actions/service-accounts";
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
    active: true,
    grantTypes: ["client_credentials"],
  },
  { id: "c2", clientId: "taken", grantTypes: ["client_credentials"] },
  {
    id: "c3",
    clientId: "legacy-m2m",
    active: false,
    grantTypes: ["client_credentials"],
  },
];

// `list`: the cached clients; `null` leaves the cache empty so the list is fetched.
function renderWizard(
  initialOAuthClientId?: string,
  list: typeof clients | null = clients,
) {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Number.POSITIVE_INFINITY },
    },
  });
  if (list) qc.setQueryData(oauthClientKeys.list(), list);
  qc.setQueryData(serviceAccountKeys.list(), [
    { id: "x", oauthClientId: "c2" },
  ]);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  render(<ServiceAccountWizard initialOAuthClientId={initialOAuthClientId} />, {
    wrapper,
  });
}

beforeEach(() => vi.clearAllMocks());

const next = () =>
  userEvent.click(screen.getByRole("button", { name: "Continuar" }));
/** Step 1 «Dados da conta»: type a name and continue to step 2. */
async function nameAccount(name = "Nightly") {
  await userEvent.type(screen.getByLabelText("Nome *"), name);
  await next();
}

describe("ServiceAccountWizard — existing client", () => {
  it("orders the steps as the board: Dados da conta, Cliente OAuth, Perfis e permissões", () => {
    renderWizard();
    const titles = [
      "Dados da conta",
      "Cliente OAuth",
      "Perfis e permissões",
    ].map((title) => screen.getAllByText(title)[0]);
    expect(
      titles[0].compareDocumentPosition(titles[1]) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      titles[1].compareDocumentPosition(titles[2]) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // Step 1 asks for the account details.
    expect(screen.getByLabelText("Nome *")).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("walks the three steps and creates the account", async () => {
    renderWizard();
    expect(
      screen.getByText("Nada é criado até confirmar no último passo."),
    ).toBeInTheDocument();
    await nameAccount("Nightly Invoice ETL");

    await userEvent.click(screen.getByRole("combobox"));
    expect(
      screen.queryByRole("option", { name: /taken/ }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("option", { name: /etl-runner-m2m/ }),
    );
    await next();

    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await waitFor(() =>
      expect(createServiceAccount).toHaveBeenCalledWith({
        oauthClientId: "c1",
        name: "Nightly Invoice ETL",
        description: undefined,
        active: true,
        roleIds: [],
        permissionIds: [],
      }),
    );
    // Board T17 «Fim do assistente».
    expect(
      await screen.findByRole("heading", { name: "Conta de serviço criada" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/já pode obter tokens com o cliente/),
    ).toHaveTextContent(
      "«Nightly Invoice ETL» já pode obter tokens com o cliente etl-runner-m2m e ainda não tem perfis.",
    );
    expect(screen.getByRole("link", { name: "Ver cliente" })).toHaveAttribute(
      "href",
      "/settings/accounts/clients/c1",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Ver conta de serviço" }),
    );
    expect(push).toHaveBeenCalledWith("/settings/accounts/services/sa-new");
  });

  it("preselects a deep-linked client on step 2", async () => {
    renderWizard("c1");
    expect(screen.getByText("Faturação")).toBeInTheDocument(); // inherited application, by name
    await nameAccount();
    expect(screen.getByRole("combobox")).toHaveTextContent(/ETL/);
    await next();
    expect(
      screen.getByRole("button", { name: "Criar conta" }),
    ).toBeInTheDocument();
  });

  it("keeps the account details after Anterior", async () => {
    renderWizard("c1");
    await nameAccount();
    expect(screen.getByRole("combobox")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Anterior" }));
    expect(screen.getByLabelText("Nome *")).toHaveValue("Nightly");
  });

  it("keeps the identity when going back from step 3", async () => {
    renderWizard("c1");
    await nameAccount();
    await next();
    await userEvent.click(screen.getByRole("button", { name: "Anterior" }));
    await userEvent.click(screen.getByRole("button", { name: "Anterior" }));
    expect(screen.getByLabelText("Nome *")).toHaveValue("Nightly");
  });

  it("follows an inactive existing client instead of offering a choice", async () => {
    renderWizard("c3");
    expect(
      screen.queryByRole("checkbox", { name: "Ativa na criação" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Estado: segue o cliente OAuth (Inativo)."),
    ).toBeInTheDocument();
    await nameAccount("Legacy");
    await next();
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await waitFor(() =>
      expect(createServiceAccount).toHaveBeenCalledWith(
        expect.objectContaining({ oauthClientId: "c3", active: false }),
      ),
    );
  });

  it("toasts when the create call throws", async () => {
    vi.mocked(createServiceAccount).mockRejectedValueOnce(
      new Error("Rede indisponível"),
    );
    renderWizard("c1");
    await nameAccount();
    await next();
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith({
        id: "service-accounts.create",
        type: "error",
        title: "Não foi possível criar a conta",
        description: "Rede indisponível",
      }),
    );
    expect(push).not.toHaveBeenCalled();
  });

  it("explains a 409 as the client already having an account", async () => {
    vi.mocked(createServiceAccount).mockResolvedValueOnce({
      success: false,
      status: 409,
      error: "Conflict",
    });
    renderWizard("c1");
    await nameAccount();
    await next();
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith({
        id: "service-accounts.create",
        type: "error",
        title: "Não foi possível criar a conta",
        description:
          "Este cliente OAuth já tem uma conta de serviço. Escolha outro cliente no passo 2.",
      }),
    );
    expect(push).not.toHaveBeenCalled();
  });

  it("warns when a deep-linked client is not available", () => {
    renderWizard("c2");
    expect(
      screen.getByText(/Este cliente não pode receber uma conta de serviço/),
    ).toBeInTheDocument();
  });
});

describe("ServiceAccountWizard — Cancelar", () => {
  const cancel = () => screen.getByRole("button", { name: "Cancelar" });

  it("leaves straight away while only the defaults are set", async () => {
    renderWizard("c1"); // a deep-linked client is a default, not input
    await userEvent.click(cancel());
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(push).toHaveBeenCalledWith("/settings/accounts/services");
  });

  it("asks before leaving with a client picked but not confirmed", async () => {
    renderWizard();
    await nameAccount();
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(
      screen.getByRole("option", { name: /etl-runner-m2m/ }),
    );
    await userEvent.click(cancel());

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
    expect(push).not.toHaveBeenCalled();
  });

  it("asks before leaving with a name typed on step 1, and leaves on confirm", async () => {
    renderWizard("c1");
    await userEvent.type(screen.getByLabelText("Nome *"), "Nightly");
    await userEvent.click(cancel());
    await userEvent.click(
      await screen.findByRole("button", { name: "Sair sem guardar" }),
    );
    expect(push).toHaveBeenCalledWith("/settings/accounts/services");
  });
});

describe("ServiceAccountWizard — while creating", () => {
  it("offers neither Anterior nor Cancelar until the create call settles", async () => {
    let finish: (v: never) => void = () => {};
    vi.mocked(createServiceAccount).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve as never;
      }),
    );
    renderWizard("c1");
    await nameAccount();
    await next();
    expect(
      screen.getByRole("button", { name: "Anterior" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Anterior" }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.queryByRole("button", { name: "Cancelar" }),
    ).not.toBeInTheDocument();
    finish({ success: true, data: { id: "sa-new", name: "x" } } as never);
    expect(
      await screen.findByRole("heading", { name: "Conta de serviço criada" }),
    ).toBeInTheDocument();
  });
});

describe("ServiceAccountWizard — step 2, Cliente OAuth", () => {
  it("names the client radio group", async () => {
    renderWizard();
    await nameAccount();
    expect(
      screen.getByRole("radiogroup", { name: "Cliente OAuth" }),
    ).toBeInTheDocument();
  });

  it("moves focus to the new step title", async () => {
    renderWizard("c1");
    await nameAccount();
    expect(
      screen.getByRole("heading", { name: "Cliente OAuth" }),
    ).toHaveFocus();
  });

  it("starts on a new client when none is available, and says what it creates", async () => {
    renderWizard(undefined, []);
    await nameAccount();
    expect(
      screen.getByRole("radio", { name: "Registar um novo cliente" }),
    ).toBeChecked();
    expect(
      screen.getByText("Cria um cliente do tipo máquina só para esta conta."),
    ).toBeInTheDocument();
  });

  it("explains why nothing can be picked when switching to existing with none", async () => {
    renderWizard(undefined, []);
    await nameAccount();
    await userEvent.click(
      screen.getByRole("radio", { name: "Usar um cliente OAuth existente" }),
    );
    expect(
      screen.getByText(
        "Não há clientes de máquina livres: todos já têm conta de serviço.",
      ),
    ).toBeInTheDocument();
  });

  it("says a pick is needed when Continuar is pressed with none", async () => {
    renderWizard();
    await nameAccount();
    await next();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Escolha um cliente para continuar.",
    );
  });

  it('shows the load error instead of "no clients", and retries', async () => {
    vi.mocked(listOAuthClients).mockRejectedValueOnce(new Error("boom"));
    renderWizard(undefined, null);
    await nameAccount();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "Não foi possível carregar os clientes disponíveis.",
    );
    expect(alert).toHaveTextContent(
      "Pode tentar novamente ou registar um novo cliente.",
    );
    expect(screen.queryByText(/Não há clientes de máquina/)).toBeNull();
    const calls = vi.mocked(listOAuthClients).mock.calls.length;
    await userEvent.click(
      screen.getByRole("button", { name: "Tentar novamente" }),
    );
    await waitFor(() =>
      expect(vi.mocked(listOAuthClients).mock.calls.length).toBeGreaterThan(
        calls,
      ),
    );
  });
});
