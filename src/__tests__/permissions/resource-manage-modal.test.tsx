import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  available: {} as Record<string, unknown>,
  assigned: {} as Record<string, unknown>,
  add: vi.fn(),
  remove: vi.fn(),
  igrpToast: vi.fn(),
}));

vi.mock("@igrp/igrp-framework-react-design-system", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useIGRPToast: () => ({ igrpToast: h.igrpToast }),
}));
vi.mock("@/features/departments/use-departments", () => ({
  useAvailableResources: () => h.available,
  useDepartmentResources: () => h.assigned,
  useAddResourcesToDepartment: () => ({ mutateAsync: h.add }),
  useRemoveResourcesFromDepartment: () => ({ mutateAsync: h.remove }),
}));

import { ManageResourcesModal } from "@/features/permissions/components/resource-manage-modal";

import { renderWithIntl } from "../helpers/intl";

const resource = (name: string) => ({
  id: name,
  name,
  type: "MENU",
  status: "ACTIVE",
});

const show = () =>
  renderWithIntl(
    <ManageResourcesModal
      departmentCode="RH"
      departmentName="Recursos Humanos"
      open
      onOpenChange={() => {}}
    />,
  );

beforeEach(() => {
  h.available = {
    data: [resource("NEW")],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  };
  h.assigned = {
    data: [resource("OLD")],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  };
  h.add.mockReset().mockResolvedValue({ success: true });
  h.remove.mockReset().mockResolvedValue({ success: true });
  h.igrpToast.mockReset();
});
afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

describe("ManageResourcesModal", () => {
  it("titles the dialog with the department", () => {
    show();
    expect(
      screen.getByRole("dialog", { name: /Recursos de Recursos Humanos/ }),
    ).toBeInTheDocument();
  });

  it("load failure offers retry", async () => {
    const availableRefetch = vi.fn();
    const assignedRefetch = vi.fn();
    h.available = {
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: availableRefetch,
    };
    h.assigned = {
      data: undefined,
      isLoading: false,
      isError: false,
      refetch: assignedRefetch,
    };
    show();
    expect(
      screen.getByText("Não foi possível carregar os recursos."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Verifique a ligação e tente novamente."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Nenhum recurso encontrado")).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Tentar novamente" }),
    );
    expect(availableRefetch).toHaveBeenCalled();
    expect(assignedRefetch).toHaveBeenCalled();
  });

  it("removing a resource says it can be undone", async () => {
    show();
    await userEvent.click(
      screen.getByRole("switch", { name: "Remover recurso OLD" }),
    );
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveAccessibleName("Remover «OLD» de Recursos Humanos?");
    expect(dialog).toHaveAccessibleDescription(
      "Os perfis deste departamento deixam de ter acesso a este recurso. Pode voltar a adicioná-lo.",
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Remover recurso" }),
    );
    await waitFor(() =>
      expect(h.remove).toHaveBeenCalledWith({
        departmentCode: "RH",
        resourceCodes: ["OLD"],
      }),
    );
  });

  it("a refused removal keeps the dialog open", async () => {
    vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
    h.remove.mockResolvedValue({ success: false, error: "boom" });
    show();
    await userEvent.click(
      screen.getByRole("switch", { name: "Remover recurso OLD" }),
    );
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Remover recurso",
      }),
    );
    await waitFor(() =>
      expect(h.igrpToast).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "permissions.resource-remove",
          type: "error",
        }),
      ),
    );
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("a refused add toasts the error and no success", async () => {
    h.add.mockResolvedValue({ success: false, error: "boom" });
    show();
    await userEvent.click(
      screen.getByRole("switch", { name: "Adicionar recurso NEW" }),
    );
    await waitFor(() =>
      expect(h.igrpToast).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "permissions.resource-add",
          type: "error",
        }),
      ),
    );
    expect(h.igrpToast).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: "success" }),
    );
  });

  it("hides the summary while loading and after a load failure", () => {
    h.available = { ...h.available, data: undefined, isLoading: true };
    h.assigned = { ...h.assigned, data: undefined };
    const { unmount } = show();
    expect(screen.queryByText(/de 0 recursos/)).toBeNull();
    unmount();
    h.available = {
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: vi.fn(),
    };
    h.assigned = { ...h.assigned, data: undefined };
    show();
    expect(screen.queryByText(/de 0 recursos/)).toBeNull();
  });

  it("shows the summary once loaded", () => {
    show();
    expect(screen.getByText("1 de 2 recursos adicionados")).toBeInTheDocument();
  });
});
