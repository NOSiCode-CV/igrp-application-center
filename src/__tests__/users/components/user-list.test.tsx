import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

// Mock the DS surface inline — the real package has heavy transitive imports
// (server-only, IGRP framework wiring) that break under vitest/jsdom.
// We only need light stand-ins that render children so the row action menu
// items are visible without dropdown interaction.
vi.mock("@igrp/igrp-framework-react-design-system", async (importOriginal) => {
  const Passthrough = ({ children }: { children?: React.ReactNode }) => (
    <>{children}</>
  );
  return {
    ...(await importOriginal<object>()),
    Badge: Passthrough,
    DropdownMenu: Passthrough,
    DropdownMenuContent: Passthrough,
    DropdownMenuItem: ({
      children,
      onSelect,
    }: {
      children?: React.ReactNode;
      onSelect?: () => void;
    }) => (
      <button type="button" onClick={onSelect}>
        {children}
      </button>
    ),
    DropdownMenuTrigger: ({ children }: { children?: React.ReactNode }) => (
      <button type="button" aria-label="row-actions">
        {children}
      </button>
    ),
    // biome-ignore lint/suspicious/noExplicitAny: <any is not recommmend to use>
    IGRPDataTable: ({ columns, data }: { columns: any[]; data: any[] }) => (
      <table>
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
    Tabs: ({ children }: { children?: React.ReactNode }) => (
      <div>{children}</div>
    ),
    TabsContent: ({ children }: { children?: React.ReactNode }) => (
      <div>{children}</div>
    ),
    TabsList: ({ children }: { children?: React.ReactNode }) => (
      <div>{children}</div>
    ),
    TabsTrigger: ({ children }: { children?: React.ReactNode }) => (
      <div>{children}</div>
    ),
    useIGRPToast: () => ({ igrpToast: vi.fn() }),
  };
});

// Stub local components / utils that have unrelated imports.
vi.mock("@/features/users/components/user-invite-dialog", () => ({
  UserInviteDialog: () => null,
}));

vi.mock("@/features/users/use-users", () => ({
  useUsers: () => ({
    data: [
      { id: "u1", name: null, email: "ana@x.cv", status: "ACTIVE" },
      { id: "me", name: "Eu", email: "eu@x.cv", status: "ACTIVE" },
      { id: "u3", name: "Rui", email: "rui@x.cv", status: "ACTIVE" },
    ],
    error: null,
  }),
  useGetUserInvitations: () => ({
    data: [
      {
        id: 1,
        identifierValue: "pending@x.cv",
        status: "PENDING",
        invitationDate: "2026-05-01",
      },
      {
        id: 2,
        identifierValue: "canceled@x.cv",
        status: "CANCELED",
        invitationDate: "2026-05-01",
      },
    ],
    isLoading: false,
  }),
  useUpdateUserStatus: () => ({ mutate: vi.fn(), isPending: false }),
  useCancelUserInvitation: () => ({ mutate: vi.fn(), isPending: false }),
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
  render(
    <UserList initialUsers={[]} initialInvitations={[]} currentUserId="me" />,
    { wrapper },
  );
}

describe("UserList row menus", () => {
  it("offers Reenviar on a pending invite and no menu on a canceled one", async () => {
    renderList();
    expect(
      screen.queryByRole("button", { name: "Ações para canceled@x.cv" }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Ações para pending@x.cv" }),
    );
    expect(
      screen.getByRole("menuitem", { name: /Reenviar Convite/ }),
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
});
