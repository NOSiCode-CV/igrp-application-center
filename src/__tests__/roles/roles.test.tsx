import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

// Built once: unstable mocked query data makes vitest run out of memory.
const roles = {
  data: [
    {
      id: 1,
      code: "ADMIN",
      name: "Admin",
      description: null,
      departmentCode: "DEPT1",
      parentCode: null,
      status: "ACTIVE",
    },
  ],
  isLoading: false,
  error: null,
};
const { igrpToast } = vi.hoisted(() => ({ igrpToast: vi.fn() }));

vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  useIGRPToast: () => ({ igrpToast }),
}));

const departments = {
  data: [{ code: "RH", name: "Recursos Humanos" }],
};
const state = { current: roles };
const mutation = { mutateAsync: vi.fn(), isPending: false };

vi.mock("@/features/departments/use-departments", () => ({
  useRoles: () => state.current,
  useCreateRole: () => mutation,
  useUpdateRole: () => mutation,
  useDeleteRole: () => mutation,
  useDepartments: () => departments,
}));

import { RoleFormDialog } from "@/features/roles/components/role-form-dialog";
import { RolesListTree } from "@/features/roles/components/role-tree-list";
import en from "@/i18n/messages/en.json";

import { renderWithIntl } from "../helpers/intl";

afterEach(cleanup);

describe("RolesListTree", () => {
  it("renders in Portuguese by default", () => {
    renderWithIntl(<RolesListTree departmentCode="DEPT1" />);
    expect(
      screen.getByText("Perfis deste departamento e as permissões de cada um."),
    ).toBeTruthy();
    expect(screen.getByText("Novo Perfil")).toBeTruthy();
  });

  it("renders in English", () => {
    renderWithIntl(<RolesListTree departmentCode="DEPT1" />, {
      locale: "en",
    });
    expect(
      screen.getByText("Roles in this department and the permissions of each."),
    ).toBeTruthy();
    expect(screen.getByText("New role")).toBeTruthy();
    expect(screen.getByText("Active")).toBeTruthy();
    expect(screen.getByText("No description")).toBeTruthy();
  });
});

describe("RolesListTree empty", () => {
  it("shows a no-results empty state when the search matches nothing", () => {
    renderWithIntl(<RolesListTree departmentCode="DEPT1" />, { locale: "en" });
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "zzz-no-match" },
    });
    const status = screen.getByRole("status");
    expect(status.getAttribute("data-kind")).toBe("no-results");
    expect(status.textContent).toContain(en.roles.list.noResultsTitle);
  });

  it("shows a first-time empty state with the create button", () => {
    state.current = { ...roles, data: [] };
    try {
      renderWithIntl(<RolesListTree departmentCode="DEPT1" />, {
        locale: "en",
      });
    } finally {
      state.current = roles;
    }
    const status = screen.getByRole("status");
    expect(status.getAttribute("data-kind")).toBe("first-time");
    expect(status.textContent).toContain(en.roles.list.emptyTitle);
    expect(status.textContent).toContain(en.roles.list.newRole);
  });
});

describe("RolesListTree search", () => {
  it("shows every item again when the search is cleared", () => {
    state.current = {
      ...roles,
      data: [
        roles.data[0],
        { ...roles.data[0], id: 2, code: "EDITOR", name: "Editor" },
      ],
    };
    try {
      renderWithIntl(<RolesListTree departmentCode="DEPT1" />, {
        locale: "en",
      });
      const search = screen.getByRole("searchbox", {
        name: en.roles.list.searchPlaceholder,
      });
      fireEvent.change(search, { target: { value: "edit" } });
      expect(screen.queryByText("Admin")).toBeNull();
      expect(screen.getByText("Editor")).toBeTruthy();
      fireEvent.change(search, { target: { value: "" } });
      expect(screen.getByText("Admin")).toBeTruthy();
      expect(screen.getByText("Editor")).toBeTruthy();
    } finally {
      state.current = roles;
    }
  });
});

describe("Role form", () => {
  const show = (props: Partial<Parameters<typeof RoleFormDialog>[0]> = {}) =>
    renderWithIntl(
      <RoleFormDialog
        open
        onOpenChange={() => {}}
        departmentCode="RH"
        {...props}
      />,
    );

  it("role form marks required fields and names the department", async () => {
    const user = userEvent.setup();
    show();
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAccessibleName("Novo perfil");
    expect(dialog).toHaveAccessibleDescription(
      "O perfil fica em Recursos Humanos e agrupa permissões que pode atribuir a utilizadores.",
    );
    expect(
      screen
        .getByRole("textbox", { name: /Nome/ })
        .getAttribute("aria-required"),
    ).toBe("true");
    const code = screen.getByRole("textbox", { name: /Código/ });
    expect(code.getAttribute("aria-required")).toBe("true");
    expect(
      screen.getByText("Use apenas maiúsculas, números e _ (ex.: RH_GESTOR)."),
    ).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Criar perfil" }));
    expect(await screen.findByText("Indique o código.")).toBeTruthy();
  });

  it("labels the description field «Descrição»", () => {
    show();
    expect(screen.getByRole("textbox", { name: "Descrição" })).toBeTruthy();
  });

  it("keeps the dialog open and toasts when the update fails", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    mutation.mutateAsync.mockResolvedValue({ success: false, error: "boom" });
    show({
      onOpenChange,
      role: {
        id: 1,
        code: "ADMIN",
        name: "Admin",
        description: null,
        departmentCode: "RH",
        parentCode: null,
        status: "ACTIVE",
      },
    });
    await user.click(
      screen.getByRole("button", { name: "Guardar alterações" }),
    );
    await waitFor(() =>
      expect(igrpToast).toHaveBeenCalledWith(
        expect.objectContaining({ id: "roles.update", type: "error" }),
      ),
    );
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it("edits with a read-only code", () => {
    show({
      role: {
        id: 1,
        code: "ADMIN",
        name: "Admin",
        description: null,
        departmentCode: "RH",
        parentCode: null,
        status: "ACTIVE",
      },
    });
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Editar perfil");
    expect(
      screen
        .getByRole("textbox", { name: /Código/ })
        .getAttribute("aria-disabled"),
    ).toBe("true");
    expect(
      screen.getByText("O código não muda depois de criado."),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Guardar alterações" }),
    ).toBeTruthy();
  });
});
