import {
  type DepartmentDTO,
  DepartmentStatus,
} from "@igrp/platform-access-management-client-ts";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const mutation = { mutateAsync: vi.fn(), isPending: false };
const finance: DepartmentDTO = {
  id: 1,
  code: "FIN",
  name: "Finanças",
  status: DepartmentStatus.ACTIVE,
};

vi.mock("@/features/departments/use-departments", () => ({
  useCreateDepartment: () => mutation,
  useUpdateDepartment: () => mutation,
}));

import { DepartmentFormDialog } from "@/features/departments/components/dept-form-dialog";
import pt from "@/i18n/messages/pt.json";

import { renderWithIntl } from "../../helpers/intl";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const nameRequired = pt.departments.validation.nameMin;

describe("DepartmentFormDialog validation timing", () => {
  it("shows the required error on blur, not while typing", async () => {
    const user = userEvent.setup();
    renderWithIntl(
      <DepartmentFormDialog open onOpenChange={() => {}} department={null} />,
    );
    const name = screen.getByPlaceholderText(
      pt.departments.form.namePlaceholder,
    );
    const code = screen.getByPlaceholderText(
      pt.departments.form.codePlaceholder,
    );

    await user.click(name);
    await user.tab();
    expect(await screen.findByText(nameRequired)).toBeTruthy();

    // The code field validates itself once on focus (onFocus -> trigger).
    // Typing must not re-validate it: the message stays the one from focus.
    await user.click(code);
    const onFocus = (await screen.findAllByRole("alert")).map(
      (e) => e.textContent,
    );
    await user.keyboard("a");
    const afterTyping = screen.getAllByRole("alert").map((e) => e.textContent);
    expect(afterTyping).toEqual(onFocus);
  });

  it("shows schema messages instead of the browser balloon", async () => {
    const user = userEvent.setup();
    renderWithIntl(
      <DepartmentFormDialog open onOpenChange={() => {}} department={null} />,
    );
    const form = screen
      .getByPlaceholderText(pt.departments.form.namePlaceholder)
      .closest("form");
    expect(form?.hasAttribute("noValidate")).toBe(true);

    await user.click(
      screen.getByRole("button", { name: pt.departments.form.submitCreate }),
    );
    expect(
      await screen.findByText("Indique o nome do departamento."),
    ).toBeTruthy();
    expect(
      screen.getByText("Indique o código, p. ex. DEPT_FINANCAS."),
    ).toBeTruthy();
  });

  it("titles the dialog for each case", () => {
    const { unmount } = renderWithIntl(
      <DepartmentFormDialog open onOpenChange={() => {}} department={null} />,
    );
    expect(screen.getByText("Novo departamento")).toBeTruthy();
    expect(
      screen.getByText("Os departamentos agrupam perfis, permissões e menus."),
    ).toBeTruthy();
    unmount();

    const sub = renderWithIntl(
      <DepartmentFormDialog
        open
        onOpenChange={() => {}}
        department={null}
        parent={finance}
      />,
    );
    expect(screen.getByText("Novo subdepartamento de Finanças")).toBeTruthy();
    sub.unmount();

    renderWithIntl(
      <DepartmentFormDialog
        open
        onOpenChange={() => {}}
        department={finance}
        parent={null}
      />,
    );
    expect(screen.getByText("Editar departamento")).toBeTruthy();
  });

  it("keeps the dialog open and the parent after create and add another", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    mutation.mutateAsync.mockResolvedValue({ success: true });
    renderWithIntl(
      <DepartmentFormDialog
        open
        onOpenChange={onOpenChange}
        department={null}
        parent={finance}
      />,
    );
    const name = screen.getByPlaceholderText(
      pt.departments.form.namePlaceholder,
    ) as HTMLInputElement;
    const code = screen.getByPlaceholderText(
      pt.departments.form.codePlaceholder,
    ) as HTMLInputElement;
    await user.type(name, "Contabilidade");
    await user.clear(code);
    await user.type(code, "CONT");

    await user.click(
      screen.getByRole("button", { name: "Criar e adicionar outro" }),
    );

    await waitFor(() => expect(mutation.mutateAsync).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(name.value).toBe(""));
    expect(code.value).toBe("");
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(screen.getByText("Novo subdepartamento de Finanças")).toBeTruthy();
  });

  it("shows the parent's name, not its code", () => {
    renderWithIntl(
      <DepartmentFormDialog
        open
        onOpenChange={() => {}}
        department={null}
        parent={finance}
      />,
    );
    const parent = screen.getByLabelText(
      pt.departments.form.parent,
    ) as HTMLInputElement;
    expect(parent.value).toBe("Finanças");
  });

  it("asks before closing with unsaved changes", async () => {
    const user = userEvent.setup();
    renderWithIntl(
      <DepartmentFormDialog open onOpenChange={() => {}} department={null} />,
    );
    await user.type(
      screen.getByPlaceholderText(pt.departments.form.namePlaceholder),
      "Rec",
    );
    await user.keyboard("{Escape}");
    expect(await screen.findByText("Sair sem guardar?")).toBeTruthy();
  });
});
