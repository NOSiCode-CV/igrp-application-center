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

import { DepartmentDetail } from "@/features/departments/components/dept-detail";

import { renderWithIntl } from "../helpers/intl";

afterEach(cleanup);

describe("DepartmentDetail", () => {
  it("names the department with an h2 and adds no h1", () => {
    renderWithIntl(
      <DepartmentDetail
        department={{ code: "RH", name: "Recursos Humanos" } as DepartmentDTO}
        onEdit={() => {}}
        onManageApps={() => {}}
      />,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Recursos Humanos" }),
    ).toBeTruthy();
    expect(screen.queryAllByRole("heading", { level: 1 })).toHaveLength(0);
  });
});
