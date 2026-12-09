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
  it("names the subdepartments that go with it", () => {
    show(2);
    expect(document.body.querySelector("p p")).toBeNull();
    expect(
      screen.getByText("Também elimina 2 subdepartamentos e os perfis deles."),
    ).toBeTruthy();
  });

  it("says nothing about subdepartments for a leaf", () => {
    show(0);
    expect(screen.queryByText(/Também elimina/)).toBeNull();
    expect(screen.getByText(pt.departments.delete.description)).toBeTruthy();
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
