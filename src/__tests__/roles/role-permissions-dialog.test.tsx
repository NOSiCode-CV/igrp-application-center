import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// Built once: unstable mocked query data makes vitest run out of memory.
const permissions = {
  data: [
    { id: 1, name: "read_users", description: "Read users" },
    { id: 2, name: "write_roles", description: "Write roles" },
  ],
  isLoading: false,
};
const byRole = { data: [], isLoading: false, error: null };
const mutation = { mutateAsync: vi.fn(), isPending: false };

vi.mock("@/features/departments/use-departments", () => ({
  useDepartmentPermissions: () => permissions,
  usePermissionsByRole: () => byRole,
  useAddPermissionsToRole: () => mutation,
  useRemovePermissionsFromRole: () => mutation,
}));

import { RoleDetails } from "@/features/roles/components/role-permissions-dialog";
import en from "@/i18n/messages/en.json";

import { renderWithIntl } from "../helpers/intl";

afterEach(cleanup);

describe("RoleDetails filter", () => {
  it("shows every item again when the search is cleared", () => {
    renderWithIntl(
      <RoleDetails
        departmentCode="DEPT1"
        role={{ code: "ADMIN", name: "Admin" } as never}
        open
        onOpenChange={() => {}}
      />,
      { locale: "en" },
    );
    const search = screen.getByRole("searchbox", {
      name: en.roles.permissions.filterPlaceholder,
    }) as HTMLInputElement;
    fireEvent.change(search, { target: { value: "write" } });
    expect(search.value).toBe("write");
    expect(screen.queryByText("read_users")).toBeNull();
    expect(screen.getByText("write_roles")).toBeTruthy();
    fireEvent.change(search, { target: { value: "" } });
    expect(screen.getByText("read_users")).toBeTruthy();
    expect(screen.getByText("write_roles")).toBeTruthy();
  });
});
