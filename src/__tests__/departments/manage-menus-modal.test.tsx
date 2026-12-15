import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  available: {} as Record<string, unknown>,
  assigned: {} as Record<string, unknown>,
  add: vi.fn(),
  remove: vi.fn(),
  apps: {} as Record<string, unknown>,
}));

vi.mock("@/features/departments/use-departments", () => ({
  useDepartmentAvailableMenus: () => h.available,
  useDepartmentMenus: () => h.assigned,
  useAddMenusToDepartment: () => ({ mutateAsync: h.add }),
  useRemoveMenusFromDepartment: () => ({ mutateAsync: h.remove }),
}));
vi.mock("@/features/applications/use-applications", () => ({
  useApplications: () => h.apps,
}));

import { ManageMenusModal } from "@/features/departments/components/modal/manage-menus-modal";

import { renderWithIntl } from "../helpers/intl";

const menu = (code: string) => ({
  code,
  name: `Menu ${code}`,
  applicationCode: "APP",
  type: "MENU_PAGE",
});

const show = () =>
  renderWithIntl(
    <ManageMenusModal
      departmentCode="RH"
      departmentName="Recursos Humanos"
      open
      onOpenChange={() => {}}
    />,
  );

beforeEach(() => {
  h.apps = {
    data: [{ code: "APP", name: "App um", type: "INTERNAL" }],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  };
  h.available = {
    data: [menu("NEW")],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  };
  h.assigned = {
    data: [menu("OLD")],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  };
  h.add.mockReset().mockResolvedValue({ success: true });
  h.remove.mockReset().mockResolvedValue({ success: true });
});
afterEach(cleanup);

describe("ManageMenusModal", () => {
  it("shows the load error instead of the empty list", async () => {
    const refetch = vi.fn();
    h.assigned = { data: undefined, isLoading: false, isError: true, refetch };
    const user = userEvent.setup();
    show();
    expect(screen.queryByText("Não há menus disponíveis")).toBeNull();
    expect(screen.getByText("Menus de Recursos Humanos")).toBeTruthy();
    expect(
      screen.getByText("Não foi possível carregar os menus."),
    ).toBeTruthy();
    expect(
      screen.getByText("Verifique a ligação e tente novamente."),
    ).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(refetch).toHaveBeenCalled();
  });

  it("saves added and removed menus in one go", async () => {
    const user = userEvent.setup();
    show();
    await user.click(await screen.findByRole("checkbox", { name: /Menu NEW/ }));
    await user.click(screen.getByRole("checkbox", { name: /Menu OLD/ }));
    await user.click(screen.getByRole("button", { name: /Guardar/ }));
    await waitFor(() =>
      expect(h.add).toHaveBeenCalledWith({
        appCode: "APP",
        departmentCode: "RH",
        menuCodes: ["NEW"],
      }),
    );
    expect(h.remove).toHaveBeenCalledWith({
      appCode: "APP",
      departmentCode: "RH",
      menuCodes: ["OLD"],
    });
  });

  it("hides the count while loading", () => {
    h.available = { data: undefined, isLoading: true, isError: false };
    h.assigned = { data: undefined, isLoading: true, isError: false };
    show();
    expect(screen.getByText("A carregar…")).toBeTruthy();
    expect(screen.queryByText(/0 de 0/)).toBeNull();
  });

  it("shows an empty state when the department has no apps", () => {
    h.apps = { data: [], isLoading: false, isError: false, refetch: vi.fn() };
    show();
    expect(
      screen.getByText("Este departamento ainda não tem aplicações"),
    ).toBeTruthy();
    expect(screen.queryByText("A carregar…")).toBeNull();
  });

  it("shows the error when the apps query fails", async () => {
    const refetch = vi.fn();
    h.apps = { data: undefined, isLoading: false, isError: true, refetch };
    const user = userEvent.setup();
    show();
    expect(screen.queryByText("A carregar…")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(refetch).toHaveBeenCalled();
  });
});
