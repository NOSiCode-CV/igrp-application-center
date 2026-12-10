import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  toast: vi.fn(),
  addRole: vi.fn(),
  removeRole: vi.fn(),
  refetch: vi.fn(),
  rolesState: { current: {} as Record<string, unknown> },
}));

vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  useIGRPToast: () => ({ igrpToast: mocks.toast }),
}));

vi.mock("@/features/users/use-users", () => ({
  useUserRoles: () => ({
    data: [
      {
        id: 1,
        code: "RH_GESTOR",
        name: "Gestor",
        departmentCode: "DEPT_RH",
        permissions: [],
      },
    ],
  }),
  useAddUserRole: () => ({ mutateAsync: mocks.addRole }),
  useRemoveUserRole: () => ({ mutateAsync: mocks.removeRole }),
}));

vi.mock("@/features/departments/use-departments", () => ({
  useDepartments: () => ({
    data: [{ code: "DEPT_RH", name: "Recursos Humanos" }],
  }),
  useRoles: () => mocks.rolesState.current,
}));

import { UserAssignRolesDialog } from "@/features/users/components/user-assign-roles-dialog";

import { renderWithIntl } from "../../helpers/intl";

const ROLES = [
  { id: 1, code: "RH_GESTOR", name: "Gestor", departmentCode: "DEPT_RH" },
  { id: 2, code: "RH_FORMADOR", name: "Formador", departmentCode: "DEPT_RH" },
  {
    id: 3,
    code: "DEPT_IGRP.superadmin",
    name: "Superadmin",
    departmentCode: "DEPT_RH",
  },
];

const open = () =>
  renderWithIntl(
    <UserAssignRolesDialog
      userId="u1"
      userName="Tânia dos Santos"
      open
      onOpenChange={() => {}}
    />,
  );

describe("UserAssignRolesDialog", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.addRole.mockResolvedValue({ success: true });
    mocks.rolesState.current = { data: ROLES, isLoading: false };
  });

  it("names the user in the title", () => {
    open();
    expect(
      screen.getByText("Atribuir perfis a Tânia dos Santos"),
    ).toBeInTheDocument();
  });

  it("already assigned roles are checked and locked", () => {
    open();
    const gestor = screen.getByRole("option", { name: /Gestor/ });
    expect(gestor).toHaveAttribute("aria-selected", "true");
    expect(gestor).toHaveAttribute("aria-disabled", "true");
    expect(gestor).toHaveTextContent("Já atribuído");
  });

  it("sends only new roles with the validity", async () => {
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole("option", { name: /Formador/ }));
    await user.type(screen.getByLabelText(/Válido até/), "31/01/2027");
    await user.click(
      screen.getByRole("button", { name: "Atribuir perfis", hidden: true }),
    );
    await waitFor(() =>
      expect(mocks.addRole).toHaveBeenCalledWith({
        id: "u1",
        departmentCode: "DEPT_RH",
        request: { roles: ["RH_FORMADOR"], expiresAt: "2027-01-31" },
      }),
    );
    expect(mocks.removeRole).not.toHaveBeenCalled();
  });

  it("shows retry when roles fail to load", async () => {
    mocks.rolesState.current = {
      data: undefined,
      isLoading: false,
      error: new Error("boom"),
      refetch: mocks.refetch,
    };
    const user = userEvent.setup();
    open();
    expect(
      screen.getByText("Não foi possível carregar a lista."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(mocks.refetch).toHaveBeenCalled();
  });

  it("has no reason field", () => {
    open();
    expect(screen.queryByText(/Motivo/)).not.toBeInTheDocument();
  });

  it("does not offer the superadmin role", () => {
    open();
    expect(screen.queryByText(/Superadmin/)).not.toBeInTheDocument();
  });

  it("keeps the dialog open and toasts when the API rejects", async () => {
    mocks.addRole.mockResolvedValue({ success: false, error: "nope" });
    // The DS reports the rejected onConfirm via reportError.
    vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
    const user = userEvent.setup();
    open();
    await user.click(screen.getByRole("option", { name: /Formador/ }));
    await user.click(
      screen.getByRole("button", { name: "Atribuir perfis", hidden: true }),
    );
    await waitFor(() =>
      expect(mocks.toast).toHaveBeenCalledWith(
        expect.objectContaining({ id: "users.roles-assign", type: "error" }),
      ),
    );
    expect(
      screen.getByRole("option", { name: /Formador/ }),
    ).toBeInTheDocument();
  });
});
