import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  roles: { current: [] as unknown[] },
  removeRole: vi.fn(),
  addRole: vi.fn(),
  igrpToast: vi.fn(),
}));

vi.mock("@igrp/igrp-framework-react-design-system", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  // The real table renders cards under jsdom; a plain table keeps the cells testable.
  // biome-ignore lint/suspicious/noExplicitAny: <test stub>
  IGRPDataTable: ({ columns, data }: { columns: any[]; data: any[] }) => (
    <table>
      <thead>
        <tr>
          {columns.map((col) => (
            <th key={col.id}>
              {typeof col.header === "function" ? col.header() : col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row) => (
          <tr key={row.id}>
            {columns.map((col) => (
              <td key={col.id}>
                {col.cell
                  ? col.cell({ row: { original: row } })
                  : col.accessorFn(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  ),
  useIGRPToast: () => ({ igrpToast: mocks.igrpToast }),
}));

vi.mock("@/features/users/use-users", () => ({
  useUserRoles: () => ({ data: mocks.roles.current, isLoading: false }),
  // The signed-in user's roles must never be shown for the viewed user.
  useGetCurrentUserRoles: () => ({
    data: [
      {
        id: 99,
        code: "DEPT_X.mine",
        name: "Meu perfil",
        departmentCode: "DEPT_X",
        permissions: [],
      },
    ],
    isLoading: false,
  }),
  useRemoveUserRole: () => ({
    mutateAsync: mocks.removeRole,
    isPending: false,
    variables: undefined,
  }),
  useAddUserRole: () => ({ mutateAsync: mocks.addRole }),
}));

vi.mock("@/features/departments/use-departments", () => ({
  useDepartments: () => ({
    data: [{ code: "DEPT_RH", name: "Recursos Humanos" }],
  }),
}));

vi.mock("@/features/users/components/user-assign-roles-dialog", () => ({
  UserAssignRolesDialog: () => null,
}));

import UserRoleList from "@/features/users/components/user-role-list";

import { renderWithIntl } from "../../helpers/intl";

const user = { id: "u1", name: "Tânia dos Santos", email: "t@x.cv" };
const role = (over: object) => ({
  id: 1,
  code: "DEPT_RH.gestor",
  name: "Gestor",
  departmentCode: "DEPT_RH",
  permissions: [],
  ...over,
});

function renderList() {
  // biome-ignore lint/suspicious/noExplicitAny: partial user DTO
  return renderWithIntl(<UserRoleList user={user as any} />);
}

afterEach(() => {
  vi.restoreAllMocks();
});

beforeEach(() => {
  mocks.removeRole.mockReset();
  mocks.addRole.mockReset();
  mocks.igrpToast.mockClear();
  mocks.roles.current = [
    role({}),
    role({
      id: 2,
      code: "DEPT_IGRP.superadmin",
      name: "Superadmin",
      departmentCode: "DEPT_IGRP",
    }),
  ];
});

describe("UserRoleList", () => {
  it("lists the viewed user's roles, not the signed-in user's", () => {
    renderList();
    expect(screen.getByText("Gestor")).toBeInTheDocument();
    expect(screen.queryByText("Meu perfil")).not.toBeInTheDocument();
  });

  it("shows department names", () => {
    renderList();
    expect(
      screen.getByRole("columnheader", { name: "Perfil" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: "Departamento" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Recursos Humanos")).toBeInTheDocument();
    expect(screen.queryByText("DEPT_RH")).not.toBeInTheDocument();
    // No match: falls back to the code.
    expect(screen.getByText("DEPT_IGRP")).toBeInTheDocument();
  });

  it("the superadmin role cannot be revoked", () => {
    renderList();
    expect(
      screen.getByText("Único superadministrador: não pode ser revogado"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Revogar Gestor" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Revogar Superadmin" }),
    ).not.toBeInTheDocument();
  });

  it("revoke asks with the department name", async () => {
    mocks.removeRole.mockResolvedValue({ success: true });
    renderList();
    // One action: the DS shows a direct button, not a ⋯ menu.
    await userEvent.click(
      screen.getByRole("button", { name: "Revogar Gestor" }),
    );
    const dialog = await screen.findByRole("alertdialog");
    expect(
      within(dialog).getByText(
        "Revogar «Gestor» de Tânia dos Santos no departamento Recursos Humanos?",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "Perde as permissões que este perfil lhe dá. Pode voltar a atribuí-lo depois.",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog.parentElement as HTMLElement).queryByRole("textbox"),
    ).toBeNull();
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Revogar perfil" }),
    );
    await waitFor(() =>
      expect(mocks.removeRole).toHaveBeenCalledWith({
        id: "u1",
        departmentCode: "DEPT_RH",
        roleCodes: ["DEPT_RH.gestor"],
      }),
    );
  });

  it("a failed revoke keeps the dialog open and toasts", async () => {
    // The DS reports the rejected action via reportError.
    vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
    mocks.removeRole.mockResolvedValue({ success: false, error: "boom" });
    renderList();
    await userEvent.click(
      screen.getByRole("button", { name: "Revogar Gestor" }),
    );
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Revogar perfil",
      }),
    );
    await waitFor(() =>
      expect(mocks.igrpToast).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "users.role-revoke-DEPT_RH.gestor",
          type: "error",
        }),
      ),
    );
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("undo after a revoke assigns the role again", async () => {
    mocks.removeRole.mockResolvedValue({ success: true });
    mocks.addRole.mockResolvedValue({ success: true });
    renderList();
    await userEvent.click(
      screen.getByRole("button", { name: "Revogar Gestor" }),
    );
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Revogar perfil",
      }),
    );
    await waitFor(() => expect(mocks.igrpToast).toHaveBeenCalled());
    const toast = mocks.igrpToast.mock.calls[0][0];
    toast.action.onClick();
    await waitFor(() =>
      expect(mocks.addRole).toHaveBeenCalledWith({
        id: "u1",
        departmentCode: "DEPT_RH",
        request: { roles: ["DEPT_RH.gestor"] },
      }),
    );
  });

  it("empty state invites to assign", () => {
    mocks.roles.current = [];
    renderList();
    expect(screen.getByText("Sem perfis")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Este utilizador ainda não tem perfis. Atribua um perfil para lhe dar acesso.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "Atribuir perfis" }).length,
    ).toBeGreaterThan(0);
  });
});
