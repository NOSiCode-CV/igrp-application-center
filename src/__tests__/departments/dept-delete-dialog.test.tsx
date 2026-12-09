import type { DepartmentDTO } from "@igrp/platform-access-management-client-ts";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/departments/use-departments", () => ({
  useDeleteDepartment: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

import { DepartmentDeleteDialog } from "@/features/departments/components/dept-delete-dialog";
import pt from "@/i18n/messages/pt.json";

import { renderWithIntl } from "../helpers/intl";

const dept = { code: "RH", name: "Recursos Humanos" } as DepartmentDTO;

const show = (descendants: number) =>
  renderWithIntl(
    <DepartmentDeleteDialog
      open
      onOpenChange={() => {}}
      deptToDelete={dept}
      descendants={descendants}
    />,
  );

afterEach(cleanup);

describe("DepartmentDeleteDialog", () => {
  it("puts the subdepartments in the dialog description", () => {
    show(2);
    expect(document.body.querySelector("p p")).toBeNull();
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveAccessibleDescription(/2 subdepartamentos/);
    expect(dialog).toHaveAccessibleDescription(/destes departamentos/);
  });

  it("says nothing about subdepartments for a leaf", () => {
    show(0);
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).not.toHaveAccessibleDescription(/Também elimina/);
    expect(dialog).toHaveAccessibleDescription(/deste departamento perdem/);
  });

  it("still asks for the code", async () => {
    const user = userEvent.setup();
    show(1);
    const action = screen.getByRole("button", {
      name: pt.departments.tree.delete,
    });
    expect(action.getAttribute("aria-disabled")).toBe("true");
    await user.type(screen.getByRole("textbox"), "RH");
    expect(action.getAttribute("aria-disabled")).not.toBe("true");
  });
});
