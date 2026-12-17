import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MenuPermissions } from "@/features/departments/components/dept-menu";

import { renderWithIntl } from "../helpers/intl";

// Built once: a fresh array per render makes the memoised tree loop.
const MENUS = [
  { code: "m1", name: "Painel", applicationCode: "APP", roles: [] },
  { code: "m2", name: "Relatórios", applicationCode: "APP", roles: [] },
];
const APPS = [{ code: "APP", name: "App" }];
const ROLES = [{ code: "admin", name: "Administrador" }];

const refetch = vi.fn();
const menusQuery = {
  data: MENUS as unknown,
  isLoading: false,
  isError: false,
  refetch,
};

vi.mock("@/features/departments/use-departments", () => ({
  useDepartmentMenus: () => menusQuery,
  useDepartmentApplications: () => ({
    data: APPS,
    isLoading: false,
    isError: false,
  }),
  useRoles: () => ({ data: ROLES, isLoading: false, isError: false }),
}));
vi.mock("@/features/departments/components/modal/manage-menus-modal", () => ({
  ManageMenusModal: () => null,
}));
vi.mock("@/features/applications/use-applications", () => ({
  useAddRolesToMenu: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useRemoveRolesFromMenu: () => ({ isPending: false, mutateAsync: vi.fn() }),
}));

beforeEach(() => {
  refetch.mockClear();
  menusQuery.data = MENUS;
  menusQuery.isError = false;
});

describe("MenuPermissions states", () => {
  it("shows an alert with retry on a query error, not the empty state", async () => {
    menusQuery.data = undefined;
    menusQuery.isError = true;
    renderWithIntl(
      <MenuPermissions departmentCode="D1" departmentName="Finanças" />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível carregar os menus.",
    );
    expect(screen.queryByText("Nenhum menu encontrado")).toBeNull();

    await userEvent.click(
      screen.getByRole("button", { name: /tentar novamente/i }),
    );
    expect(refetch).toHaveBeenCalledOnce();
  });

  it("gives no results its own title and a clear-search action", async () => {
    renderWithIntl(
      <MenuPermissions departmentCode="D1" departmentName="Finanças" />,
    );
    await userEvent.type(
      await screen.findByPlaceholderText("Pesquisar menu…"),
      "zzz",
    );

    expect(
      screen.getByText("Nenhum menu corresponde à pesquisa"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Nenhum menu encontrado")).toBeNull();

    await userEvent.click(
      screen.getByRole("button", { name: "Limpar pesquisa" }),
    );
    await waitFor(() => expect(screen.getByText("Painel")).toBeInTheDocument());
  });
});
