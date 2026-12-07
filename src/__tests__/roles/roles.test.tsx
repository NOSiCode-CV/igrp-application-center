import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// Built once: unstable mocked query data makes vitest run out of memory.
const roles = {
  data: [
    {
      id: 1,
      code: "ADMIN",
      name: "Admin",
      description: null,
      departmentCode: "DEPT1",
      parentCode: null,
      status: "ACTIVE",
    },
  ],
  isLoading: false,
  error: null,
};
const state = { current: roles };
const mutation = { mutateAsync: vi.fn(), isPending: false };

vi.mock("@/features/departments/use-departments", () => ({
  useRoles: () => state.current,
  useCreateRole: () => mutation,
  useUpdateRole: () => mutation,
  useDeleteRole: () => mutation,
}));

import { RoleDeleteDialog } from "@/features/roles/components/role-delete-dialog";
import { RoleFormDialog } from "@/features/roles/components/role-form-dialog";
import { RolesListTree } from "@/features/roles/components/role-tree-list";
import en from "@/i18n/messages/en.json";

import { renderWithIntl } from "../helpers/intl";

afterEach(cleanup);

describe("RolesListTree", () => {
  it("renders in Portuguese by default", () => {
    renderWithIntl(<RolesListTree departmentCode="DEPT1" />);
    expect(screen.getByText("Gerir e reorganizar os perfis.")).toBeTruthy();
    expect(screen.getByText("Novo Perfil")).toBeTruthy();
  });

  it("renders in English", () => {
    renderWithIntl(<RolesListTree departmentCode="DEPT1" />, {
      locale: "en",
    });
    expect(screen.getByText("Manage and reorganize the roles.")).toBeTruthy();
    expect(screen.getByText("New role")).toBeTruthy();
    expect(screen.getByText("Active")).toBeTruthy();
    expect(screen.getByText("N/A")).toBeTruthy();
  });
});

describe("RolesListTree empty", () => {
  it("shows a no-results empty state when the search matches nothing", () => {
    renderWithIntl(<RolesListTree departmentCode="DEPT1" />, { locale: "en" });
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "zzz-no-match" },
    });
    const status = screen.getByRole("status");
    expect(status.getAttribute("data-kind")).toBe("no-results");
    expect(status.textContent).toContain(en.roles.list.noResultsTitle);
  });

  it("shows a first-time empty state with the create button", () => {
    state.current = { ...roles, data: [] };
    try {
      renderWithIntl(<RolesListTree departmentCode="DEPT1" />, {
        locale: "en",
      });
    } finally {
      state.current = roles;
    }
    const status = screen.getByRole("status");
    expect(status.getAttribute("data-kind")).toBe("first-time");
    expect(status.textContent).toContain(en.roles.list.emptyTitle);
    expect(status.textContent).toContain(en.roles.list.newRole);
  });
});

describe("Role dialogs", () => {
  it("renders the form in English", () => {
    renderWithIntl(
      <RoleFormDialog
        open
        onOpenChange={() => {}}
        departmentCode="DEPT1"
        parentRoleName="ADMIN"
      />,
      { locale: "en" },
    );
    expect(screen.getByText("Create new role")).toBeTruthy();
    expect(screen.getByPlaceholderText("Role name")).toBeTruthy();
  });

  it("renders the delete confirmation in English", () => {
    renderWithIntl(
      <RoleDeleteDialog
        open
        onOpenChange={() => {}}
        departmentCode="DEPT1"
        roleToDelete="ADMIN"
        roleName="Administrador"
      />,
      { locale: "en" },
    );
    expect(screen.getByText("Role name")).toBeTruthy();
    expect(screen.getByPlaceholderText("Type 'ADMIN' to confirm")).toBeTruthy();
  });
});
