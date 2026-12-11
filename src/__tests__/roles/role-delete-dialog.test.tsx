import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const { igrpToast, mutation } = vi.hoisted(() => ({
  igrpToast: vi.fn(),
  mutation: { mutateAsync: vi.fn(), isPending: false },
}));

vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  useIGRPToast: () => ({ igrpToast }),
}));

vi.mock("@/features/departments/use-departments", () => ({
  useDeleteRole: () => mutation,
}));

import { RoleDeleteDialog } from "@/features/roles/components/role-delete-dialog";

import { renderWithIntl } from "../helpers/intl";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const show = (onOpenChange = vi.fn()) =>
  renderWithIntl(
    <RoleDeleteDialog
      open
      onOpenChange={onOpenChange}
      departmentCode="RH"
      roleToDelete="FDL_TEST"
      roleName="permission fdl test"
    />,
  );

describe("RoleDeleteDialog", () => {
  it("delete asks for the code and names the role", async () => {
    const user = userEvent.setup();
    show();
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveAccessibleName(
      "Eliminar o perfil «permission fdl test»?",
    );
    expect(dialog).toHaveAccessibleDescription(
      /Os utilizadores com este perfil perdem as permissões que ele concede\. Não é possível anular\./,
    );
    const action = screen.getByRole("button", { name: "Eliminar perfil" });
    expect(action.getAttribute("aria-disabled")).toBe("true");
    await user.type(screen.getByRole("textbox"), "FDL_TEST");
    expect(action.getAttribute("aria-disabled")).not.toBe("true");
  });

  it("delete failure keeps the dialog open with the typed code", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    mutation.mutateAsync.mockResolvedValue({ success: false, error: "boom" });
    // The DS reports the rejection through reportError; it is expected here.
    const swallow = (e: ErrorEvent) => e.preventDefault();
    window.addEventListener("error", swallow);
    show(onOpenChange);
    await user.type(screen.getByRole("textbox"), "FDL_TEST");
    await user.click(screen.getByRole("button", { name: "Eliminar perfil" }));
    await waitFor(() =>
      expect(igrpToast).toHaveBeenCalledWith(
        expect.objectContaining({ id: "roles.delete", type: "error" }),
      ),
    );
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe(
      "FDL_TEST",
    );
    window.removeEventListener("error", swallow);
  });

  it("toasts and closes on success", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    mutation.mutateAsync.mockResolvedValue({ success: true });
    show(onOpenChange);
    await user.type(screen.getByRole("textbox"), "FDL_TEST");
    await user.click(screen.getByRole("button", { name: "Eliminar perfil" }));
    await waitFor(() =>
      expect(igrpToast).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "success",
          title: "Perfil eliminado",
          description: "permission fdl test foi eliminado.",
        }),
      ),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
