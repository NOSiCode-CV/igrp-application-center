// Board M28: deleting an application asks for its name, goes back to the list
// when it worked, and stays open with the server's reason when it failed.

import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  useIGRPToast: () => ({ igrpToast: toast }),
  IGRPIcon: () => null,
}));

const { toast, deleteApplication, push } = vi.hoisted(() => ({
  toast: vi.fn(),
  deleteApplication: vi.fn(),
  push: vi.fn(),
}));
vi.mock("@/features/applications/use-applications", () => ({
  useDeleteApplication: () => ({
    mutateAsync: deleteApplication,
    isPending: false,
  }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ApplicationDeleteDialog } from "@/features/applications/components/application-delete-dialog";

import { renderWithIntl } from "../helpers/intl";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderDialog() {
  const onOpenChange = vi.fn();
  renderWithIntl(
    <ApplicationDeleteDialog
      code="GESTAO_PESSOAL"
      name="Gestão de pessoal"
      open
      onOpenChange={onOpenChange}
    />,
  );
  return { onOpenChange };
}

describe("ApplicationDeleteDialog (M28)", () => {
  it("uses the board's title, description and action", () => {
    renderDialog();
    expect(
      screen.getByRole("alertdialog", {
        name: "Eliminar a aplicação «Gestão de pessoal»?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Os menus e as atribuições desta aplicação são eliminados. Não é possível anular.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cancelar" }),
    ).toBeInTheDocument();
  });

  it("deletes only once the name is typed, then goes back to the list", async () => {
    deleteApplication.mockResolvedValue({ success: true, data: "ok" });
    renderDialog();
    const user = userEvent.setup();
    const action = screen.getByRole("button", { name: "Eliminar aplicação" });
    await user.click(action);
    expect(deleteApplication).not.toHaveBeenCalled();
    await user.type(screen.getByRole("textbox"), "Gestão de pessoal");
    await user.click(action);
    await waitFor(() =>
      expect(deleteApplication).toHaveBeenCalledWith("GESTAO_PESSOAL"),
    );
    expect(push).toHaveBeenCalledWith("/settings/applications");
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "success",
        title: "Aplicação eliminada",
      }),
    );
  });

  it("stays open and shows the server's reason when the delete fails", async () => {
    deleteApplication.mockResolvedValue({
      success: false,
      error: "A aplicação tem menus em uso.",
    });
    // The DS dialog reports the rejected onAction via reportError.
    const reported = vi
      .spyOn(globalThis, "reportError")
      .mockImplementation(() => {});
    const { onOpenChange } = renderDialog();
    const user = userEvent.setup();
    await user.type(screen.getByRole("textbox"), "Gestão de pessoal");
    await user.click(
      screen.getByRole("button", { name: "Eliminar aplicação" }),
    );
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "error",
          description: "A aplicação tem menus em uso.",
        }),
      ),
    );
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(push).not.toHaveBeenCalled();
    expect(reported).toHaveBeenCalled();
    reported.mockRestore();
  });
});
