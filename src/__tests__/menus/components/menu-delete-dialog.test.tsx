// Deleting a menu: the design system dialog asks for the menu code, shows the
// subtree that goes away, closes only once the delete succeeded, and stays
// open when it fails.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The real design system pulls the whole lucide icon set through vitest's
// transform and exhausts the worker heap; only the icon and the toast are
// replaced, the dialog is the real one.
vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  useIGRPToast: () => ({ igrpToast: toast }),
  IGRPIcon: () => null,
}));

const { toast, deleteMenu } = vi.hoisted(() => ({
  toast: vi.fn(),
  deleteMenu: vi.fn(),
}));
vi.mock("@/features/applications/use-applications", () => ({
  useDeleteMenu: () => ({ mutateAsync: deleteMenu, isPending: false }),
}));

import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  MenuDeleteDialog,
  type MenuDeleteTarget,
} from "@/features/menus/components/menu-delete-dialog";

import { renderWithIntl } from "../../helpers/intl";

const PAGE: MenuDeleteTarget = {
  code: "HOME",
  name: "Home",
  type: "MENU_PAGE",
  children: [],
};

const FOLDER: MenuDeleteTarget = {
  code: "PASTA",
  name: "Pasta Menu",
  type: "FOLDER",
  children: Array.from({ length: 6 }, (_, i) => ({
    code: `P${i + 1}`,
    name: `Menu ${i + 1}`,
    type: "MENU_PAGE",
  })),
};

function renderDialog(
  menuToDelete: MenuDeleteTarget,
  locale: "en" | "pt" = "en",
) {
  const onOpenChange = vi.fn();
  renderWithIntl(
    <MenuDeleteDialog
      appCode="APP"
      open
      onOpenChange={onOpenChange}
      menuToDelete={menuToDelete}
    />,
    { locale },
  );
  return { onOpenChange };
}

async function typeCodeAndConfirm(code: string, button: string) {
  const user = userEvent.setup();
  await user.type(screen.getByRole("textbox"), code);
  await user.click(screen.getByRole("button", { name: button }));
}

beforeEach(() => {
  // The design system reports a rejected delete through reportError; jsdom would fail the run on it.
  globalThis.reportError = vi.fn();
  toast.mockReset();
  deleteMenu.mockReset();
});
afterEach(cleanup);

describe("MenuDeleteDialog", () => {
  it("confirms with the design system dialog", async () => {
    deleteMenu.mockResolvedValue({ success: true, data: "HOME" });
    const { onOpenChange } = renderDialog(PAGE, "pt");

    expect(screen.getByRole("alertdialog")).toHaveTextContent("HOME");
    expect(
      screen.getByRole("heading", { name: "Eliminar esta página?" }),
    ).toBeInTheDocument();

    await typeCodeAndConfirm("HOME", "Eliminar página");
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(deleteMenu).toHaveBeenCalledWith({
      appCode: "APP",
      menuCode: "HOME",
    });
  });

  it("toasts in sentence case", async () => {
    deleteMenu.mockResolvedValue({ success: true, data: "HOME" });
    renderDialog(PAGE, "pt");
    await typeCodeAndConfirm("HOME", "Eliminar página");
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "success",
          title: "Menu eliminado",
          description: "Home já não aparece na navegação.",
        }),
      ),
    );

    cleanup();
    toast.mockReset();
    deleteMenu.mockResolvedValue({ success: false, error: "Menu in use" });
    renderDialog(PAGE, "pt");
    await typeCodeAndConfirm("HOME", "Eliminar página");
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "error",
          title: "Não foi possível eliminar o menu",
        }),
      ),
    );
  });

  it("shows what a folder takes with it and collapses the rest", () => {
    renderDialog(FOLDER);
    const contents = screen.getByRole("list", { name: "Contains 6 menus" });
    expect(contents).toHaveTextContent("Menu 1");
    expect(contents).toHaveTextContent("Menu 4");
    expect(contents).not.toHaveTextContent("Menu 5");
    expect(contents).toHaveTextContent("and 2 more");
  });

  it("stays open and reports the error when the delete fails", async () => {
    deleteMenu.mockResolvedValue({ success: false, error: "Menu in use" });
    const { onOpenChange } = renderDialog(PAGE);
    await typeCodeAndConfirm("HOME", "Delete page");
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ type: "error", description: "Menu in use" }),
      ),
    );
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("shows the translated generic text for the server's pt fallback", async () => {
    deleteMenu.mockResolvedValue({
      success: false,
      error: "Erro interno do servidor",
    });
    renderDialog(PAGE);
    await typeCodeAndConfirm("HOME", "Delete page");
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "error",
          description: "Something went wrong. Please try again.",
        }),
      ),
    );
  });

  it("closes from Cancel", async () => {
    const { onOpenChange } = renderDialog(PAGE);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("reads from the pt catalog", () => {
    renderDialog(FOLDER, "pt");
    expect(
      screen.getByRole("heading", { name: "Eliminar esta pasta?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("list", { name: "Contém 6 menus" }),
    ).toHaveTextContent("e mais 2");
  });
});
