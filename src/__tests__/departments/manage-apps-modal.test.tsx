import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  available: {} as Record<string, unknown>,
  assigned: {} as Record<string, unknown>,
  add: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@/features/departments/use-departments", () => ({
  useDepartmentAvailableApps: () => h.available,
  useAddApplicationsToDepartment: () => ({ mutateAsync: h.add }),
  useRemoveApplicationsFromDepartment: () => ({ mutateAsync: h.remove }),
}));
vi.mock("@/features/applications/use-applications", () => ({
  useApplications: () => h.assigned,
}));

import { ManageAppsModal } from "@/features/departments/components/modal/manage-apps-modal";

import { renderWithIntl } from "../helpers/intl";

const app = (code: string, type: string) => ({
  code,
  name: `App ${code}`,
  type,
});

const show = () =>
  renderWithIntl(
    <ManageAppsModal
      departmentCode="RH"
      departmentName="Recursos Humanos"
      open
      onOpenChange={() => {}}
    />,
  );

beforeEach(() => {
  h.available = {
    data: [app("NEW", "INTERNAL")],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  };
  h.assigned = {
    data: [app("OLD", "SYSTEM")],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  };
  h.add.mockReset().mockResolvedValue({ success: true });
  h.remove.mockReset().mockResolvedValue({ success: true });
});
afterEach(cleanup);

describe("ManageAppsModal", () => {
  it("shows the load error instead of the empty list", async () => {
    const refetch = vi.fn();
    h.available = { data: undefined, isLoading: false, isError: true, refetch };
    const user = userEvent.setup();
    show();
    expect(screen.queryByText("Não há aplicações disponíveis")).toBeNull();
    expect(screen.getByText("Aplicações de Recursos Humanos")).toBeTruthy();
    expect(
      screen.getByText("Não foi possível carregar as aplicações."),
    ).toBeTruthy();
    expect(
      screen.getByText("Verifique a ligação e tente novamente."),
    ).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(refetch).toHaveBeenCalled();
  });

  it("saves added and removed apps in one go", async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole("checkbox", { name: /App NEW/ }));
    await user.click(screen.getByRole("checkbox", { name: /App OLD/ }));
    await user.click(screen.getByRole("button", { name: /Guardar/ }));
    await waitFor(() =>
      expect(h.add).toHaveBeenCalledWith({
        code: "RH",
        appCodes: ["NEW"],
      }),
    );
    expect(h.remove).toHaveBeenCalledWith({ code: "RH", appCodes: ["OLD"] });
  });

  it("names the app type in plain words", () => {
    show();
    expect(screen.getByText("Interna")).toBeTruthy();
    expect(screen.getByText("Sistema")).toBeTruthy();
  });
});
