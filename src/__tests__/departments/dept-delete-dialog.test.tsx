import type { DepartmentDTO } from "@igrp/platform-access-management-client-ts";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

// RH has 3 roles, its subdepartment FOR has 2: the dialog counts all 5.
const rolesByDept: Record<string, { code: string }[]> = {
  RH: [{ code: "A" }, { code: "B" }, { code: "C" }],
  FOR: [{ code: "D" }, { code: "E" }],
};
vi.mock("@/features/departments/use-departments", () => ({
  useDeleteDepartment: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRolesOf: (codes: string[]) =>
    codes.map((code) => ({ data: rolesByDept[code] ?? [] })),
}));

import { DepartmentDeleteDialog } from "@/features/departments/components/dept-delete-dialog";
import pt from "@/i18n/messages/pt.json";

import { renderWithIntl } from "../helpers/intl";

const dept = { code: "RH", name: "Recursos Humanos" } as DepartmentDTO;

const sub = (code: string, name: string) =>
  ({ code, name, parentCode: "RH" }) as DepartmentDTO;

const show = (descendants: DepartmentDTO[]) =>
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
  it("names the department and lists what is also deleted (M03)", () => {
    show([sub("FOR", "Formação")]);
    const dialog = screen.getByRole("alertdialog");
    expect(
      screen.getByRole("heading", { name: "Eliminar «Recursos Humanos»?" }),
    ).toBeTruthy();
    expect(dialog).toHaveAccessibleDescription(
      "Esta ação não se pode desfazer.",
    );
    expect(screen.getByText("Também são eliminados:")).toBeTruthy();
    expect(screen.getByText("1 subdepartamento (Formação)")).toBeTruthy();
    expect(
      screen.getByText("5 perfis e as permissões associadas"),
    ).toBeTruthy();
  });

  it("lists no subdepartments for a leaf", () => {
    show([]);
    expect(screen.queryByText(/subdepartamento/)).toBeNull();
  });

  it("still asks for the code", async () => {
    const user = userEvent.setup();
    show([sub("FOR", "Formação")]);
    const action = screen.getByRole("button", {
      name: pt.departments.delete.action,
    });
    expect(action.getAttribute("aria-disabled")).toBe("true");
    await user.type(screen.getByRole("textbox"), "RH");
    expect(action.getAttribute("aria-disabled")).not.toBe("true");
  });
});
