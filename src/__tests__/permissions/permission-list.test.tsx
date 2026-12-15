import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

// Built once: unstable mocked query data makes vitest run out of memory.
const available = { data: [], isLoading: false };
const state = { assigned: null as unknown };
const assigned = {
  data: [{ id: 1, name: "read_users", description: "Read users" }],
  isLoading: false,
};
const mutation = { mutateAsync: vi.fn() };

const toast = vi.hoisted(() => vi.fn());
vi.mock("@igrp/igrp-framework-react-design-system", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useIGRPToast: () => ({ igrpToast: toast }),
}));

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

afterEach(() => {
  cleanup();
  toast.mockClear();
  mutation.mutateAsync.mockReset();
});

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

describe("PermissionList refused actions", () => {
  it("a refused add toasts the error and no success", async () => {
    state.assigned = { data: [], isLoading: false };
    available.data = [{ id: 2, name: "write_roles", description: "" }] as never;
    mutation.mutateAsync.mockResolvedValue({ success: false, error: "boom" });
    try {
      renderWithIntl(<PermissionList departmentCode="DEPT1" />, {
        locale: "en",
      });
      await userEvent.click(
        screen.getByRole("switch", { name: "Add permission write_roles" }),
      );
      await waitFor(() =>
        expect(toast).toHaveBeenCalledWith(
          expect.objectContaining({ type: "error" }),
        ),
      );
      expect(toast).not.toHaveBeenCalledWith(
        expect.objectContaining({ type: "success" }),
      );
    } finally {
      state.assigned = null;
      available.data = [];
    }
  });

  it("a refused revoke keeps the dialog open and names the department", async () => {
    mutation.mutateAsync.mockResolvedValue({ success: false, error: "boom" });
    // The design system reports a rejected action through reportError; jsdom would fail the run on it.
    const reportError = vi
      .spyOn(globalThis, "reportError")
      .mockImplementation(() => {});
    renderWithIntl(
      <PermissionList departmentCode="DEPT1" departmentName="Finance" />,
      { locale: "en" },
    );
    await userEvent.click(
      screen.getByRole("switch", { name: "Remove permission read_users" }),
    );
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog.textContent).toContain("Finance");
    expect(dialog.textContent).not.toContain("DEPT1");
    await userEvent.click(
      screen.getByRole("button", { name: en.permissions.revoke.confirm }),
    );
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ type: "error" }),
      ),
    );
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(reportError).toHaveBeenCalled();
    reportError.mockRestore();
  });
});

// R14: error, first-time empty and no-results are three different screens.
describe("PermissionList states", () => {
  it("an error shows an alert with a retry, not the empty state", async () => {
    const refetch = vi.fn();
    state.assigned = {
      data: undefined,
      isLoading: false,
      isError: true,
      refetch,
    };
    try {
      renderWithIntl(<PermissionList departmentCode="DEPT1" />, {
        locale: "en",
      });
      const alert = screen.getByRole("alert");
      expect(alert).toHaveTextContent(en.permissions.list.loadError);
      expect(screen.queryByText(en.permissions.list.emptyTitle)).toBeNull();
      await userEvent.click(screen.getByRole("button", { name: "Try again" }));
      expect(refetch).toHaveBeenCalled();
    } finally {
      state.assigned = null;
    }
  });

  it("a search with no match says so and clears the search", async () => {
    renderWithIntl(<PermissionList departmentCode="DEPT1" />, {
      locale: "en",
    });
    fireEvent.change(
      screen.getByRole("searchbox", {
        name: en.permissions.list.searchPlaceholder,
      }),
      { target: { value: "zzz" } },
    );
    const status = screen.getByRole("status");
    expect(status.getAttribute("data-kind")).toBe("no-results");
    expect(status).toHaveTextContent("No permission matches “zzz”.");
    expect(status).not.toHaveTextContent(en.permissions.list.emptyTitle);
    await userEvent.click(
      screen.getByRole("button", { name: en.common.actions.clearSearch }),
    );
    expect(screen.getByText("read_users")).toBeTruthy();
  });
});
