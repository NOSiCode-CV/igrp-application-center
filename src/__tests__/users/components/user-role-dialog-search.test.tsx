import type { RoleDTO } from "@igrp/platform-access-management-client-ts";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithIntl as render } from "../../helpers/intl";

const ROLES = [
  { id: 1, code: "ADMIN", name: "Administrador", status: "ACTIVE" },
  { id: 2, code: "VIEW", name: "Leitor", status: "ACTIVE" },
] as unknown as RoleDTO[];
const EMPTY: never[] = [];
const departments = {
  data: [{ code: "INV", name: "Faturação" }] as {
    code: string;
    name: string;
  }[],
};

vi.mock("@/features/departments/use-departments", () => ({
  useDepartments: () => ({ ...departments, isLoading: false, error: null }),
  useRoles: () => ({ data: ROLES, isLoading: false, error: null }),
}));
vi.mock("@/features/users/use-users", () => ({
  useUserRoles: () => ({
    data: EMPTY,
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  }),
  useAddUserRole: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRemoveUserRole: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

import { UserRolesDialog } from "@/features/users/components/user-role-dialog";

const searchbox = () =>
  screen.getByRole("searchbox", { name: /filtrar por nome/i });

beforeEach(() => {
  departments.data = [{ code: "INV", name: "Faturação" }];
});

describe("UserRolesDialog search", () => {
  it("narrows the roles while typing and restores them when cleared", async () => {
    render(<UserRolesDialog open onOpenChange={() => {}} id="u1" />);
    expect(screen.getByText("Administrador")).toBeInTheDocument();
    expect(screen.getByText("Leitor")).toBeInTheDocument();

    await userEvent.type(searchbox(), "leit");
    expect(screen.getByText("Leitor")).toBeInTheDocument();
    expect(screen.queryByText("Administrador")).not.toBeInTheDocument();

    await userEvent.clear(searchbox());
    expect(screen.getByText("Administrador")).toBeInTheDocument();
    expect(screen.getByText("Leitor")).toBeInTheDocument();
  });

  it("disables the search and says why when no department is chosen", () => {
    departments.data = [];
    render(<UserRolesDialog open onOpenChange={() => {}} id="u1" />);
    const box = searchbox();
    expect(box).toHaveAttribute("aria-disabled", "true");
    expect(box).toHaveAccessibleDescription(
      /selecione um departamento para listar os perfis/i,
    );
  });
});
