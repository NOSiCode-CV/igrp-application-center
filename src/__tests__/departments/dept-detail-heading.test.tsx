import type { DepartmentDTO } from "@igrp/platform-access-management-client-ts";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/features/permissions/components/permission-list", () => ({
  PermissionList: () => null,
}));
vi.mock("@/features/roles/components/role-tree-list", () => ({
  RolesListTree: () => null,
}));
vi.mock("@/features/departments/components/dept-menu", () => ({
  MenuPermissions: () => null,
}));
// Built once: unstable mocked query data re-renders forever.
const roles = { data: [{ code: "A" }, { code: "B" }, { code: "C" }] };
const apps = {
  data: [{ code: "X", name: "App X", type: "INTERNAL", status: "ACTIVE" }],
  isPlaceholderData: false,
  isLoading: false,
  isError: false,
};
vi.mock("@/features/departments/use-departments", () => ({
  useRoles: () => roles,
}));
vi.mock("@/features/applications/use-applications", () => ({
  useApplications: () => apps,
}));

import { DepartmentDetail } from "@/features/departments/components/dept-detail";

import { renderWithIntl } from "../helpers/intl";

afterEach(cleanup);

const actions = { onEdit: vi.fn(), onCreateSub: vi.fn(), onDelete: vi.fn() };

const show = (parentName?: string) =>
  renderWithIntl(
    <DepartmentDetail
      department={
        { code: "DEPT_RH", name: "Recursos Humanos" } as DepartmentDTO
      }
      parentName={parentName}
      actions={actions}
      onManageApps={() => {}}
    />,
  );

describe("DepartmentDetail", () => {
  it("names the department with an h2 and adds no h1", () => {
    show();
    expect(
      screen.getByRole("heading", { level: 2, name: "Recursos Humanos" }),
    ).toBeTruthy();
    expect(screen.queryAllByRole("heading", { level: 1 })).toHaveLength(0);
  });

  it("shows code, parent and description as the board (T10)", () => {
    show("Direção-Geral");
    expect(screen.getByText("Código")).toBeTruthy();
    expect(screen.getByText("DEPT_RH")).toBeTruthy();
    expect(screen.getByText("em Direção-Geral")).toBeTruthy();
    expect(screen.getByText("Sem descrição")).toBeTruthy();
  });

  it("offers a new subdepartment and the other actions in a menu", () => {
    show();
    screen.getByRole("button", { name: /Novo subdepartamento/ }).click();
    expect(actions.onCreateSub).toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: /Recursos Humanos/ }),
    ).toBeTruthy();
  });

  it("has four tabs with counts on roles and applications", () => {
    show();
    const tabs = screen.getAllByRole("tab").map((tab) => tab.textContent);
    expect(tabs).toEqual(["Perfis3", "Permissões", "Aplicações1", "Menus"]);
  });
});
