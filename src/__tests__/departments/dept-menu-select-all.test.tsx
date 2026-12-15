import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MenuPermissions } from "@/features/departments/components/dept-menu";

import { renderWithIntl } from "../helpers/intl";

const menu = (code: string, roleCodes: string[]) => ({
  code,
  name: `Menu ${code}`,
  applicationCode: "APP",
  roles: roleCodes.map((roleCode) => ({ roleCode })),
});
const MENUS = [menu("m1", ["admin", "viewer"]), menu("m2", ["admin"])];

vi.mock("@/features/departments/use-departments", () => ({
  useDepartmentMenus: () => ({ data: MENUS, isLoading: false }),
  useDepartmentApplications: () => ({
    data: [{ code: "APP", name: "App" }],
    isLoading: false,
  }),
  useRoles: () => ({
    data: [
      { code: "admin", name: "Administrador" },
      { code: "viewer", name: "Leitor" },
    ],
    isLoading: false,
  }),
}));
vi.mock("@/features/departments/components/modal/manage-menus-modal", () => ({
  ManageMenusModal: () => null,
}));
vi.mock("@/features/applications/use-applications", () => ({
  useAddRolesToMenu: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useRemoveRolesFromMenu: () => ({ isPending: false, mutateAsync: vi.fn() }),
}));

// V3-13: the column toggle is the DS checkbox, named after its role, with the
// "some" state exposed instead of the same tick as "all".
describe("MenuPermissions select-all per role", () => {
  it("names each column and exposes all, some and none", async () => {
    renderWithIntl(
      <MenuPermissions departmentCode="D1" departmentName="Finanças" />,
    );
    const table = await screen.findByRole("table");
    const admin = within(table).getByRole("checkbox", {
      name: "Selecionar todos os menus para Administrador",
    });
    const viewer = within(table).getByRole("checkbox", {
      name: "Selecionar todos os menus para Leitor",
    });
    expect(admin).toHaveAttribute("aria-checked", "true");
    expect(viewer).toHaveAttribute("aria-checked", "mixed");

    await userEvent.click(viewer);
    expect(viewer).toHaveAttribute("aria-checked", "true");
  });
});
