import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  igrpToast: vi.fn(),
  updateStatus: vi.fn(),
  cancelInvite: vi.fn(),
  search: { current: "" },
  users: { current: null as unknown[] | null },
  invites: { current: null as unknown },
}));

// The tab lives in the URL; drive a real query string.
vi.mock("next/navigation", () => ({
  usePathname: () => "/settings/users",
  useSearchParams: () => new URLSearchParams(mocks.search.current),
}));

// Mock the DS surface inline — the real package has heavy transitive imports
// (server-only, IGRP framework wiring) that break under vitest/jsdom.
// Only Badge and the data table are stubbed; the row menu is the real DS one.
vi.mock("@igrp/igrp-framework-react-design-system", async (importOriginal) => {
  const Passthrough = ({ children }: { children?: React.ReactNode }) => (
    <>{children}</>
  );
  return {
    ...(await importOriginal<object>()),
    Badge: Passthrough,
    IGRPDataTable: ({
      columns,
      data,
      notFoundLabel,
    }: {
      // biome-ignore lint/suspicious/noExplicitAny: test stub
      columns: any[];
      // biome-ignore lint/suspicious/noExplicitAny: test stub
      data: any[];
      notFoundLabel?: string;
    }) => (
      <table data-not-found={notFoundLabel}>
        <tbody>
          {data.map((row) => (
            <tr key={row.id}>
              {columns.map((col) => {
                const cell = col.cell;
                const original = row;
                const tableRow = {
                  original,
                  getValue: (k: string) => row[k],
                };
                return (
                  <td key={col.id ?? col.accessorKey}>
                    {typeof cell === "function"
                      ? cell({ row: tableRow })
                      : null}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    ),
    IGRPButton: ({
      children,
      onClick,
    }: {
      children?: React.ReactNode;
      onClick?: () => void;
    }) => (
      <button type="button" onClick={onClick}>
        {children}
      </button>
    ),
    IGRPDataTableFacetedFilterFn: () => true,
    IGRPDataTableFilterFaceted: () => null,
    IGRPDataTableFilterInput: () => null,
    IGRPDataTableHeaderDefault: () => null,
    IGRPDataTableHeaderSortToggle: () => null,
    IGRPIcon: () => null,
    IGRPPageHeader: ({ children }: { children?: React.ReactNode }) => (
      <div>{children}</div>
    ),
    IGRPUserAvatar: () => null,
    useIGRPToast: () => ({ igrpToast: mocks.igrpToast }),
  };
});

// Stub local components / utils that have unrelated imports.
vi.mock("@/features/users/components/user-invite-dialog", () => ({
  UserInviteDialog: () => null,
}));

vi.mock("@/features/users/use-users", () => ({
  useUsers: () => ({
    data: mocks.users.current ?? [
      { id: "u1", name: null, email: "ana@x.cv", status: "ACTIVE" },
      { id: "me", name: "Eu", email: "eu@x.cv", status: "ACTIVE" },
      { id: "u3", name: "Rui", email: "rui@x.cv", status: "ACTIVE" },
      { id: "u4", name: "Ana Lopes", email: "lopes@x.cv", status: "ACTIVE" },
    ],
    error: null,
  }),
  useGetUserInvitations: () =>
    mocks.invites.current ?? {
      data: [
        {
          id: 1,
          identifierValue: "pending@x.cv",
          status: "PENDING",
          invitationDate: "2026-05-01",
          department: { code: "DEPT_X", description: "Finanças" },
          expiry: "2026-06-15T12:00:00Z",
          invitationUrl: "https://x.cv/invite/1",
        },
        {
          id: 3,
          identifierValue: "noexpiry@x.cv",
          status: "PENDING",
          invitationDate: "2026-05-01",
          department: { code: "DEPT_Y", description: "Obras" },
        },
        {
          id: 2,
          identifierValue: "canceled@x.cv",
          status: "CANCELED",
          invitationDate: "2026-05-01",
        },
      ],
      isLoading: false,
    },
  useUpdateUserStatus: () => ({
    mutateAsync: mocks.updateStatus,
    isPending: false,
  }),
  useCancelUserInvitation: () => ({
    mutateAsync: mocks.cancelInvite,
    isPending: false,
  }),
  useResendUserInvitation: () => ({ mutate: vi.fn(), isPending: false }),
}));

import { UserList } from "@/features/users/components/user-list";

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      {children}
    </QueryClientProvider>
  );
}

function renderList() {
  return render(
    <UserList initialUsers={[]} initialInvitations={[]} currentUserId="me" />,
    { wrapper },
  );
}

beforeEach(() => {
  mocks.search.current = "";
  mocks.users.current = null;
  mocks.invites.current = null;
  mocks.igrpToast.mockClear();
  mocks.updateStatus.mockReset();
});

describe("UserList tabs and columns", () => {
  it("tabs are links that keep the tab in the URL", () => {
    mocks.search.current = "tab=pending";
    renderList();
    const nav = screen.getByRole("navigation");
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual([
      "?tab=active",
      "?tab=pending",
      "?tab=canceled",
    ]);
    expect(links[0]).toHaveTextContent("Ativos");
    expect(links[1]).toHaveTextContent("Pendentes");
    expect(links[2]).toHaveTextContent("Cancelados");
    expect(links[1]).toHaveAttribute("aria-current", "page");
    expect(links[0]).not.toHaveAttribute("aria-current");
    expect(screen.getByText("pending@x.cv")).toBeInTheDocument();
    expect(screen.queryByText("Rui")).not.toBeInTheDocument();
  });

  it("the user name links to the detail", () => {
    renderList();
    expect(screen.getByRole("link", { name: /Ana Lopes/ })).toHaveAttribute(
      "href",
      "/settings/users/u4",
    );
  });

  it("pending invitations show email, department and expiry", () => {
    mocks.search.current = "tab=pending";
    renderList();
    expect(screen.getByText("Finanças")).toBeInTheDocument();
    expect(screen.getByText("Obras")).toBeInTheDocument();
    expect(screen.getByText("15/06/2026")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("invitation menu uses sentence case", async () => {
    mocks.search.current = "tab=pending";
    renderList();
    await userEvent.click(
      screen.getByRole("button", {
        name: "Ações para o convite de pending@x.cv",
      }),
    );
    for (const name of [
      "Copiar ligação do convite",
      "Reenviar convite",
      "Cancelar convite",
    ]) {
      expect(screen.getByRole("menuitem", { name })).toBeInTheDocument();
    }
  });

  it("copying the link shows one toast", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    mocks.search.current = "tab=pending";
    renderList();
    await userEvent.click(
      screen.getByRole("button", {
        name: "Ações para o convite de pending@x.cv",
      }),
    );
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Copiar ligação do convite" }),
    );
    expect(writeText).toHaveBeenCalledWith("https://x.cv/invite/1");
    expect(mocks.igrpToast).toHaveBeenCalledTimes(1);
    const arg = mocks.igrpToast.mock.calls[0][0];
    expect(arg).toMatchObject({
      id: "invite.copy",
      type: "success",
      title: "Ligação copiada",
    });
    expect(arg.description).toBeUndefined();
  });

  it("tells the user when the link could not be copied", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("no")) },
      configurable: true,
    });
    mocks.search.current = "tab=pending";
    renderList();
    await userEvent.click(
      screen.getByRole("button", {
        name: "Ações para o convite de pending@x.cv",
      }),
    );
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Copiar ligação do convite" }),
    );
    expect(mocks.igrpToast).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "error",
        title: "Não foi possível copiar",
        description: "Copie a ligação manualmente.",
      }),
    );
  });
});

// The DS reports a rejected action with reportError; keep it out of the run.
const swallow = (e: ErrorEvent) => e.preventDefault();

describe("UserList status dialog", () => {
  afterEach(() => {
    window.removeEventListener("error", swallow);
  });

  it("keeps the dialog open when the status update is rejected", async () => {
    window.addEventListener("error", swallow);
    mocks.updateStatus.mockRejectedValue(new Error("boom"));
    renderList();
    await userEvent.click(
      screen.getByRole("button", { name: "Ações para Rui" }),
    );
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Desativar utilizador" }),
    );
    const dialog = screen.getByRole("alertdialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Desativar utilizador" }),
    );
    // The rejection is async: wait until the handler has dealt with it.
    await waitFor(() =>
      expect(mocks.igrpToast).toHaveBeenCalledWith(
        expect.objectContaining({ type: "error" }),
      ),
    );
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });
});

describe("UserList cancel invitation dialog", () => {
  afterEach(() => {
    window.removeEventListener("error", swallow);
  });

  it("keeps the dialog open and toasts when the cancel is rejected", async () => {
    window.addEventListener("error", swallow);
    mocks.cancelInvite.mockRejectedValue(new Error("boom"));
    mocks.search.current = "tab=pending";
    renderList();
    await userEvent.click(
      screen.getByRole("button", {
        name: "Ações para o convite de pending@x.cv",
      }),
    );
    await userEvent.click(
      screen.getByRole("menuitem", { name: /Cancelar convite/ }),
    );
    await userEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Cancelar convite",
      }),
    );
    await waitFor(() =>
      expect(mocks.igrpToast).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "users.invitation-cancel",
          type: "error",
        }),
      ),
    );
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });
});

describe("UserList row menus", () => {
  it("offers Reenviar on a pending invite and no menu on a canceled one", async () => {
    mocks.search.current = "tab=canceled";
    const view = renderList();
    expect(
      screen.queryByRole("button", {
        name: "Ações para o convite de canceled@x.cv",
      }),
    ).not.toBeInTheDocument();
    view.unmount();
    mocks.search.current = "tab=pending";
    renderList();
    await userEvent.click(
      screen.getByRole("button", {
        name: "Ações para o convite de pending@x.cv",
      }),
    );
    expect(
      screen.getByRole("menuitem", { name: /Reenviar convite/ }),
    ).toBeInTheDocument();
  });

  it("names the trigger with the fallback when the row has no name", () => {
    renderList();
    expect(
      screen.getByRole("button", { name: "Ações para ana@x.cv" }),
    ).toBeInTheDocument();
  });

  it("shows only Gerir, as a direct link, on the signed-in user's row", () => {
    renderList();
    expect(
      screen.queryByRole("button", { name: "Ações para Eu" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Gerir" })).toHaveAttribute(
      "href",
      "/settings/users/me",
    );
  });

  it("puts Desativar utilizador last, after a separator", async () => {
    renderList();
    await userEvent.click(
      screen.getByRole("button", { name: "Ações para Rui" }),
    );
    const items = screen.getAllByRole("menuitem");
    const last = items[items.length - 1];
    expect(last).toHaveTextContent("Desativar utilizador");
    expect(last.previousElementSibling).toHaveAttribute("role", "separator");
  });

  it("cancel invitation dialog names the email", async () => {
    mocks.search.current = "tab=pending";
    renderList();
    await userEvent.click(
      screen.getByRole("button", {
        name: "Ações para o convite de pending@x.cv",
      }),
    );
    await userEvent.click(
      screen.getByRole("menuitem", { name: /Cancelar convite/ }),
    );
    const dialog = screen.getByRole("alertdialog");
    expect(within(dialog).getByText("Cancelar o convite?")).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "O convite para pending@x.cv deixa de funcionar. Para dar acesso a esta pessoa, terá de enviar um novo convite.",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Cancelar convite" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Manter convite" }),
    ).toBeInTheDocument();
  });
});

// R14: «nothing yet», «nothing matches» and «failed to load» read differently.
describe("UserList states", () => {
  it("no users shows a first-time empty state, not an empty table", () => {
    mocks.users.current = [];
    renderList();
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("data-kind", "first-time");
    expect(status).toHaveTextContent("Ainda não há utilizadores");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("the users table says the filters matched nothing, with its own label", () => {
    renderList();
    expect(screen.getByRole("table")).toHaveAttribute(
      "data-not-found",
      "Nenhum utilizador corresponde aos filtros.",
    );
  });

  it("an empty invitations tab says so; a search miss has another label", () => {
    mocks.search.current = "tab=canceled";
    mocks.invites.current = { data: [], isLoading: false };
    const view = renderList();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Não há convites cancelados",
    );
    view.unmount();
    mocks.invites.current = null;
    renderList();
    expect(screen.getByRole("table")).toHaveAttribute(
      "data-not-found",
      "Nenhum convite corresponde à pesquisa.",
    );
  });

  it("an invitations load error shows an alert with a retry, not «no invitations»", async () => {
    const refetch = vi.fn();
    mocks.search.current = "tab=pending";
    mocks.invites.current = {
      data: undefined,
      isLoading: false,
      isError: true,
      refetch,
    };
    renderList();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível carregar os convites.",
    );
    expect(
      screen.queryByText("Não há convites pendentes"),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Tentar novamente" }),
    );
    expect(refetch).toHaveBeenCalled();
  });
});
