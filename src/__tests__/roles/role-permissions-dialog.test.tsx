import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Built once: unstable mocked query data makes vitest run out of memory.
const mocks = vi.hoisted(() => ({
  permissions: {
    data: [
      { id: 1, name: "users.read", description: "Read users" },
      { id: 2, name: "users.write", description: "Write users" },
      { id: 3, name: "roles.read", description: null },
    ],
    isLoading: false,
  },
  byRole: {
    data: [{ id: 1, name: "users.read", description: "Read users" }],
    isLoading: false,
    error: null,
  },
  add: vi.fn(),
  remove: vi.fn(),
  igrpToast: vi.fn(),
}));
const addMutation = { mutateAsync: mocks.add, isPending: false };
const removeMutation = { mutateAsync: mocks.remove, isPending: false };

vi.mock("@igrp/igrp-framework-react-design-system", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useIGRPToast: () => ({ igrpToast: mocks.igrpToast }),
}));

vi.mock("@/features/departments/use-departments", () => ({
  useDepartmentPermissions: () => mocks.permissions,
  usePermissionsByRole: () => mocks.byRole,
  useAddPermissionsToRole: () => addMutation,
  useRemovePermissionsFromRole: () => removeMutation,
}));

import { RoleDetails } from "@/features/roles/components/role-permissions-dialog";

import { renderWithIntl } from "../helpers/intl";

const role = { code: "DEPT1.manager", name: "Gestor" } as never;

function renderDialog() {
  const onOpenChange = vi.fn();
  renderWithIntl(
    <RoleDetails
      departmentCode="DEPT1"
      role={role}
      open
      onOpenChange={onOpenChange}
    />,
  );
  return onOpenChange;
}

beforeEach(() => {
  mocks.add.mockReset().mockResolvedValue({ success: true, data: null });
  mocks.remove.mockReset().mockResolvedValue({ success: true, data: null });
  mocks.igrpToast.mockReset();
});
afterEach(cleanup);

describe("RoleDetails", () => {
  it("title names the role and the counter is plural", async () => {
    const user = userEvent.setup();
    renderDialog();
    expect(screen.getByText("Permissões de Gestor")).toBeTruthy();
    expect(screen.getByText("1 selecionada")).toBeTruthy();
    await user.click(
      screen.getByRole("checkbox", { name: "Selecionar users.read" }),
    );
    expect(screen.getByText("Nenhuma selecionada")).toBeTruthy();
    await user.click(
      screen.getByRole("checkbox", { name: "Selecionar users.read" }),
    );
    await user.click(
      screen.getByRole("checkbox", { name: "Selecionar roles.read" }),
    );
    expect(screen.getByText("2 selecionadas")).toBeTruthy();
  });

  it("row checkboxes name the permission and start checked for the role's own", () => {
    renderDialog();
    const read = screen.getByRole("checkbox", {
      name: "Selecionar users.read",
    });
    expect(read.getAttribute("aria-checked")).toBe("true");
    expect(
      screen
        .getByRole("checkbox", { name: "Selecionar users.write" })
        .getAttribute("aria-checked"),
    ).toBe("false");
  });

  it("search narrows the rows and keeps the selection", async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.type(
      screen.getByRole("searchbox", { name: "Pesquisar permissões" }),
      "write",
    );
    expect(screen.queryByText("roles.read")).toBeNull();
    expect(screen.getByText("users.write")).toBeTruthy();
    expect(screen.getByText("1 selecionada")).toBeTruthy();
  });

  it("saves additions and removals", async () => {
    const user = userEvent.setup();
    const onOpenChange = renderDialog();
    await user.click(
      screen.getByRole("checkbox", { name: "Selecionar users.write" }),
    );
    await user.click(
      screen.getByRole("checkbox", { name: "Selecionar users.read" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Guardar permissões" }),
    );
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(mocks.add).toHaveBeenCalledTimes(1);
    expect(mocks.add).toHaveBeenCalledWith({
      departmentCode: "DEPT1",
      roleCode: "DEPT1.manager",
      permissionCodes: ["users.write"],
    });
    expect(mocks.remove).toHaveBeenCalledTimes(1);
    expect(mocks.remove).toHaveBeenCalledWith({
      departmentCode: "DEPT1",
      roleCode: "DEPT1.manager",
      permissionCodes: ["users.read"],
    });
  });

  it("a refused save keeps the dialog open and shows the server error", async () => {
    mocks.add.mockResolvedValue({ success: false, error: "IGRP_FORBIDDEN" });
    const user = userEvent.setup();
    const onOpenChange = renderDialog();
    await user.click(
      screen.getByRole("checkbox", { name: "Selecionar users.write" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Guardar permissões" }),
    );
    await waitFor(() =>
      expect(mocks.igrpToast).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "error",
          id: "roles.permissions-save",
        }),
      ),
    );
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
