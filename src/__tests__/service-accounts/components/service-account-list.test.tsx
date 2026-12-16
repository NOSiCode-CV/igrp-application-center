import type { ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import { serviceAccountKeys } from "@/features/service-accounts/query-keys";
import pt from "@/i18n/messages/pt.json";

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
  updateServiceAccountIdentity: vi.fn(),
  setServiceAccountAccess: vi.fn(),
  deleteServiceAccount: vi.fn(),
  setServiceAccountActive: vi.fn(),
}));
const APPS = { data: [{ id: 7, code: "INV", name: "Faturação" }] };
vi.mock("@/features/applications/use-applications", () => ({
  useApplications: () => APPS,
}));
const copy = vi.fn();
vi.mock("@/features/oauth-clients/use-copy-client-id", () => ({
  useCopyClientId: () => copy,
}));

import { getServiceAccountColumns } from "@/features/service-accounts/components/service-account-columns";
import { ServiceAccountList } from "@/features/service-accounts/components/service-account-list";

import { useWideViewport } from "../../helpers/viewport";

const accounts = [
  {
    id: "sa1",
    name: "Nightly Invoice",
    active: true,
    oauthClientId: "c1",
    clientId: "etl-runner-m2m",
    applicationCode: "INV",
    roleIds: [1, 2],
    roleCodes: ["INV.reader", "INV.exporter"],
    permissionIds: [9, 10, 11],
    permissionNames: ["a", "b", "c"],
  },
  {
    id: "sa2",
    name: "Legacy Reporter",
    active: false,
    oauthClientId: "c2",
    clientId: "legacy-report",
    roleIds: [],
    permissionIds: [],
  },
];

function renderList(data: unknown[]) {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Number.POSITIVE_INFINITY },
    },
  });
  qc.setQueryData(serviceAccountKeys.list(), data);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  render(<ServiceAccountList />, { wrapper });
}

useWideViewport();

describe("ServiceAccountList toolbar", () => {
  it("has no create button in the toolbar", () => {
    renderList(accounts);
    expect(screen.queryByRole("link", { name: /nova conta/i })).toBeNull();
  });

  it("names the filter comboboxes", () => {
    renderList(accounts);
    expect(
      screen.getByRole("combobox", { name: "Aplicação" }),
    ).toBeInTheDocument();
  });

  it("keeps the status column below md", () => {
    const t = createTranslator({
      locale: "pt",
      messages: pt,
      namespace: "serviceAccounts",
    });
    const status = getServiceAccountColumns({
      t,
      onToggleActive: vi.fn(),
      onDelete: vi.fn(),
      onCopy: vi.fn(),
    }).find((c) => c.id === "status");
    expect(status?.meta?.priority).toBeUndefined();
  });
});

describe("ServiceAccountList", () => {
  it("shows name, client, access summary and state", () => {
    renderList(accounts);
    const row = screen.getByRole("row", { name: /Nightly Invoice/ });
    expect(
      within(row).getByRole("link", { name: "Nightly Invoice" }),
    ).toHaveAttribute("href", "/settings/accounts/services/sa1");
    expect(
      within(row).getByRole("link", { name: "etl-runner-m2m" }),
    ).toHaveAttribute("href", "/settings/accounts/clients/c1");
    expect(
      within(row).getByText("2 perfis · 3 permissões diretas"),
    ).toBeInTheDocument();
    expect(within(row).getByText("Ativa")).toBeInTheDocument();
    expect(
      within(screen.getByRole("row", { name: /Legacy Reporter/ })).getByText(
        "Inativa",
      ),
    ).toBeInTheDocument();
  });

  it("counts and names roles from the backend's role pairs, with department", async () => {
    renderList([
      {
        ...accounts[0],
        // Two roles share a code across departments: the flat roleCodes set
        // collapses them, the pairs keep both.
        roles: [
          { id: 1, code: "reader", departmentCode: "INV" },
          { id: 2, code: "reader", departmentCode: "RH" },
        ],
        roleCodes: ["reader"],
        permissions: [{ id: 9, name: "a" }],
      },
    ]);
    const row = screen.getByRole("row", { name: /Nightly Invoice/ });
    await userEvent.click(
      within(row).getByText("2 perfis · 1 permissão direta"),
    );
    expect(screen.getByText("reader · INV")).toBeInTheDocument();
    expect(screen.getByText("reader · RH")).toBeInTheDocument();
  });

  it("names the columns as board T15 and copies the client ID from the row", async () => {
    renderList(accounts);
    const headers = screen
      .getAllByRole("columnheader")
      .map((h) => h.textContent?.trim());
    expect(headers).toContain("Conta de serviço");
    expect(headers).not.toContain("Aplicação");
    const row = screen.getByRole("row", { name: /Nightly Invoice/ });
    await userEvent.click(
      within(row).getByRole("button", {
        name: "Copiar ID do cliente etl-runner-m2m",
      }),
    );
    expect(copy).toHaveBeenCalledWith("etl-runner-m2m");
  });

  it("filters by search", async () => {
    renderList(accounts);
    await userEvent.type(screen.getByRole("searchbox"), "legacy");
    expect(screen.queryByText("Nightly Invoice")).not.toBeInTheDocument();
    expect(screen.getByText("Legacy Reporter")).toBeInTheDocument();
  });

  it("explains the empty state", () => {
    renderList([]);
    expect(
      screen.getByText("Ainda não há contas de serviço"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Criar conta de serviço" }),
    ).toHaveAttribute("href", "/settings/accounts/services/new");
  });

  it("shows a first-time state carrying the only create link", () => {
    renderList([]);
    const state = screen.getByRole("status");
    expect(state).toHaveAttribute("data-kind", "first-time");
    expect(
      within(state).getByRole("link", {
        name: "Criar conta de serviço",
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /criar/i })).toHaveLength(1);
  });

  it("offers the row actions", async () => {
    renderList(accounts);
    await userEvent.click(
      screen.getByRole("button", { name: "Ações para Nightly Invoice" }),
    );
    expect(
      screen.getByRole("menuitem", { name: /Ver detalhes/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: /Copiar ID do cliente/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: /Desativar/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: /Eliminar/ }),
    ).toBeInTheDocument();
  });
});

// Validation 375 px: on a phone each row is a card, with its state under the title.
describe("ServiceAccountList on a phone", () => {
  useWideViewport(false);

  it("shows each account as a card with its state in view", () => {
    renderList(accounts);
    expect(screen.queryByRole("columnheader")).toBeNull();
    const cards = screen.getAllByRole("listitem");
    expect(cards.length).toBeGreaterThanOrEqual(2);
    expect(cards[0]).toHaveTextContent("Nightly Invoice");
    expect(cards[0]).toHaveTextContent("Ativa");
    expect(cards[1]).toHaveTextContent("Inativa");
  });
});
