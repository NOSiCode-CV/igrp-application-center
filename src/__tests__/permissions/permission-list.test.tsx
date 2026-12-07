import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// Built once: unstable mocked query data makes vitest run out of memory.
const available = { data: [], isLoading: false };
const state = { assigned: null as unknown };
const assigned = {
  data: [{ id: 1, name: "read_users", description: "Read users" }],
  isLoading: false,
};
const mutation = { mutateAsync: vi.fn() };

vi.mock("@/features/departments/use-departments", () => ({
  useAvailablePermissions: () => available,
  useDepartmentPermissions: () => state.assigned ?? assigned,
  useAddPermissionsToDepartment: () => mutation,
  useRemovePermissionsFromDepartment: () => mutation,
}));

vi.mock("@/features/permissions/components/resource-manage-modal", () => ({
  ManageResourcesModal: () => null,
}));

import { PermissionList } from "@/features/permissions/components/permission-list";
import en from "@/i18n/messages/en.json";

import { renderWithIntl } from "../helpers/intl";

afterEach(cleanup);

describe("PermissionList", () => {
  it("renders in Portuguese by default", () => {
    renderWithIntl(<PermissionList departmentCode="DEPT1" />);
    expect(screen.getByText("Permissões")).toBeTruthy();
    expect(screen.getByText("Gerir Recursos")).toBeTruthy();
  });

  it("renders in English", () => {
    renderWithIntl(<PermissionList departmentCode="DEPT1" />, {
      locale: "en",
    });
    expect(screen.getByText("Permissions")).toBeTruthy();
    expect(screen.getByText("Manage resources")).toBeTruthy();
    expect(screen.getByLabelText("Remove permission read_users")).toBeTruthy();
  });

  it("shows an empty state when the department has no permissions", () => {
    state.assigned = { data: [], isLoading: false };
    try {
      renderWithIntl(<PermissionList departmentCode="DEPT1" />, {
        locale: "en",
      });
    } finally {
      state.assigned = null;
    }
    const status = screen.getByRole("status");
    expect(status.getAttribute("data-kind")).toBe("first-time");
    expect(status.textContent).toContain(en.permissions.list.emptyTitle);
    const buttons = screen.getAllByRole("button", {
      name: en.permissions.list.manageResources,
    });
    expect(buttons.length).toBe(1);
    expect(status.contains(buttons[0])).toBe(true);
  });
});

describe("PermissionList search", () => {
  it("shows every item again when the search is cleared", () => {
    state.assigned = {
      data: [
        { id: 1, name: "read_users", description: "Read users" },
        { id: 2, name: "write_roles", description: "Write roles" },
      ],
      isLoading: false,
    };
    try {
      renderWithIntl(<PermissionList departmentCode="DEPT1" />, {
        locale: "en",
      });
      const search = screen.getByRole("searchbox", {
        name: en.permissions.list.searchPlaceholder,
      });
      fireEvent.change(search, { target: { value: "write" } });
      expect(screen.queryByText("read_users")).toBeNull();
      expect(screen.getByText("write_roles")).toBeTruthy();
      fireEvent.change(search, { target: { value: "" } });
      expect(screen.getByText("read_users")).toBeTruthy();
      expect(screen.getByText("write_roles")).toBeTruthy();
    } finally {
      state.assigned = null;
    }
  });
});
