import type { IGRPUserDTO } from "@igrp/platform-access-management-client-ts";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HttpStatusError } from "@/lib/errors";

import { renderWithIntl } from "../../helpers/intl";

/**
 * A failed query must read as a failure (alert + retry), never as "nothing
 * here": an empty list would tell an administrator the user has no roles,
 * applications or departments when the server simply did not answer.
 */

const { q, query, mutation } = vi.hoisted(() => {
  const q = { refetch: vi.fn(), state: {} as Record<string, unknown> };
  return {
    q,
    query: () => q.state,
    mutation: { mutateAsync: vi.fn(), isPending: false },
  };
});

vi.mock("@/features/users/use-users", () => ({
  useUserRoles: query,
  useGetCurrentUserRoles: query,
  useCurrentUserActiveRole: () => ({ data: undefined }),
  useSetCurrentUserActiveRole: () => mutation,
  useRemoveUserRole: () => mutation,
  useAddUserRole: () => mutation,
  useCurrentUserApplications: query,
  useUserApplications: query,
  useCurrentUserDepartments: query,
  useUserDepartments: query,
  useUserSession: query,
  useKillUserSession: () => mutation,
  useUserAuditLogs: query,
}));
vi.mock("@/features/departments/use-departments", () => ({
  useDepartments: () => ({ data: [] }),
  useRoles: query,
  useCreateRole: () => mutation,
  useUpdateRole: () => mutation,
  useDeleteRole: () => mutation,
}));
vi.mock("@/features/users/components/user-assign-roles-dialog", () => ({
  UserAssignRolesDialog: () => null,
}));

import { DepartmentListSimple } from "@/features/departments/components/dept-list-simple-container";
import ProfileRoleList from "@/features/profile/components/profile-role-list";
import { RolesListTree } from "@/features/roles/components/role-tree-list";
import UserApplications from "@/features/users/components/user-applications";
import { UserAuditLogTab } from "@/features/users/components/user-audit-tab";
import UserRoleList from "@/features/users/components/user-role-list";
import { UserSessionsTab } from "@/features/users/components/user-sessions-tab";

const USER = { id: "u1", name: "Ana", email: "ana@x.test" } as IGRPUserDTO;

function failWith(status: number) {
  const error = new HttpStatusError(status, "Falha do servidor");
  q.state = {
    data: undefined,
    isLoading: false,
    isPending: false,
    isError: true,
    error,
    refetch: q.refetch,
  };
}

async function expectAlertWithRetry() {
  expect(screen.getByRole("alert")).toBeInTheDocument();
  await userEvent.click(
    screen.getByRole("button", { name: /tentar novamente/i }),
  );
  expect(q.refetch).toHaveBeenCalled();
}

beforeEach(() => {
  q.refetch.mockClear();
  failWith(500);
});

describe("query error → alert with retry", () => {
  it.each([
    ["UserRoleList", () => <UserRoleList user={USER} />],
    ["UserApplications (another user)", () => <UserApplications user={USER} />],
    ["UserApplications (me)", () => <UserApplications />],
    [
      "DepartmentListSimple (another user)",
      () => <DepartmentListSimple user={USER} />,
    ],
    ["DepartmentListSimple (me)", () => <DepartmentListSimple />],
    ["ProfileRoleList", () => <ProfileRoleList />],
    ["RolesListTree", () => <RolesListTree departmentCode="D1" />],
    [
      "UserSessionsTab (500)",
      () => <UserSessionsTab username="ana" userName="Ana" />,
    ],
    ["UserAuditLogTab", () => <UserAuditLogTab userId="u1" />],
  ])("%s", async (_, ui) => {
    renderWithIntl(ui());
    await expectAlertWithRetry();
  });
});

describe("UserSessionsTab", () => {
  it("reads a 404 as no session: the empty state, not an alert", () => {
    failWith(404);
    renderWithIntl(<UserSessionsTab username="ana" userName="Ana" />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("Sem sessões ativas")).toBeInTheDocument();
  });
});

describe("UserAuditLogTab", () => {
  it("announces loading", async () => {
    q.state = {
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: q.refetch,
    };
    renderWithIntl(<UserAuditLogTab userId="u1" />);
    await waitFor(() =>
      expect(
        screen
          .getAllByRole("status")
          .some((el) =>
            el.textContent?.includes("A carregar registos de auditoria…"),
          ),
      ).toBe(true),
    );
    expect(screen.queryByText("Sem registos de auditoria.")).toBeNull();
  });

  it("shows the empty state when there are no entries", () => {
    q.state = {
      data: {
        content: [],
        totalElements: 0,
        totalPages: 0,
        number: 0,
        empty: true,
      },
      isLoading: false,
      isError: false,
      refetch: q.refetch,
    };
    renderWithIntl(<UserAuditLogTab userId="u1" />);
    expect(screen.getByText("Sem registos de auditoria.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("names the failure in the alert", () => {
    renderWithIntl(<UserAuditLogTab userId="u1" />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível carregar os registos de auditoria.",
    );
  });
});
