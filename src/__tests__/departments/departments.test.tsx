import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

// Built once: unstable mocked query data makes vitest run out of memory.
const departments = {
  data: [
    {
      id: 1,
      code: "DEPT1",
      name: "Finance",
      description: null,
      status: "ACTIVE",
      parentCode: null,
    },
  ],
  isLoading: false,
  error: null,
};
const nested = {
  ...departments,
  data: [
    departments.data[0],
    { ...departments.data[0], id: 2, code: "DEPT2", name: "Marketing" },
    {
      ...departments.data[0],
      id: 3,
      code: "DEPT3",
      name: "Payroll",
      parentCode: "DEPT1",
    },
  ],
};
const mutation = { mutateAsync: vi.fn(), isPending: false };
const emptyQuery = { data: [], isLoading: false, error: null };
const state = { current: departments };

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/features/departments/use-departments", () => ({
  useDepartments: () => state.current,
  useCreateDepartment: () => mutation,
  useUpdateDepartment: () => mutation,
  useDeleteDepartment: () => mutation,
  useDepartmentAvailableApps: () => emptyQuery,
  useAddApplicationsToDepartment: () => mutation,
  useRemoveApplicationsFromDepartment: () => mutation,
}));

vi.mock("@/features/applications/use-applications", () => ({
  useApplications: () => emptyQuery,
}));

// The tab contents belong to the roles, permissions and menus features.
vi.mock("@/features/roles/components/role-tree-list", () => ({
  RolesListTree: () => null,
}));
vi.mock("@/features/permissions/components/permission-list", () => ({
  PermissionList: () => null,
}));
vi.mock("@/features/departments/components/dept-menu", () => ({
  MenuPermissions: () => null,
}));

import { DepartmentFormDialog } from "@/features/departments/components/dept-form-dialog";
import { DepartmentListTree } from "@/features/departments/components/dept-list-tree";
import { ManageAppsModal } from "@/features/departments/components/modal/manage-apps-modal";
import { makeDepartmentSchema } from "@/features/departments/dept-schemas";
import en from "@/i18n/messages/en.json";

import { renderWithIntl } from "../helpers/intl";

afterEach(cleanup);

describe("DepartmentListTree", () => {
  it("renders in Portuguese by default", () => {
    renderWithIntl(<DepartmentListTree />);
    expect(screen.getAllByText("Novo Departamento").length).toBeGreaterThan(0);
    expect(screen.getByText("Sem descrição.")).toBeTruthy();
  });

  it("renders in English", () => {
    renderWithIntl(<DepartmentListTree />, { locale: "en" });
    expect(screen.getAllByText("Department management").length).toBeGreaterThan(
      0,
    );
    expect(screen.getAllByText("New department").length).toBeGreaterThan(0);
    expect(screen.getAllByPlaceholderText("Search department…").length).toBe(1);
    expect(screen.getByText("1 department")).toBeTruthy();
    expect(screen.getByText("No description.")).toBeTruthy();
    expect(screen.getByText("Manage applications")).toBeTruthy();
    expect(screen.getByText("Active")).toBeTruthy();
  });
});

describe("DepartmentListTree empty", () => {
  it("shows the first-time empty state with the create button", () => {
    state.current = emptyQuery as never;
    try {
      renderWithIntl(<DepartmentListTree />, { locale: "en" });
    } finally {
      state.current = departments;
    }
    const main = screen
      .getAllByRole("status")
      .find((el) => el.getAttribute("data-kind") === "first-time");
    expect(main).toBeTruthy();
    expect(main?.textContent).toContain(en.departments.empty.main.title);
    expect(main?.querySelector("button")?.textContent).toContain(
      en.departments.actions.newDepartment,
    );
  });
});

describe("Department dialogs", () => {
  it("renders the form in English", () => {
    renderWithIntl(
      <DepartmentFormDialog open onOpenChange={() => {}} department={null} />,
      { locale: "en" },
    );
    expect(screen.getByText("Create new department")).toBeTruthy();
    expect(screen.getByPlaceholderText("Department name")).toBeTruthy();
    expect(screen.getByText("Save and new")).toBeTruthy();
  });

  it("suggests a code from the name until the code is edited", async () => {
    renderWithIntl(
      <DepartmentFormDialog open onOpenChange={() => {}} department={null} />,
      { locale: "en" },
    );
    const name = screen.getByPlaceholderText("Department name");
    const code = screen.getByPlaceholderText(
      "Department code",
    ) as HTMLInputElement;

    fireEvent.change(name, {
      target: { value: "Direção de Recursos Humanos" },
    });
    await waitFor(() => expect(code.value).toBe("DRH"));

    fireEvent.change(code, { target: { value: "RH" } });
    fireEvent.change(name, { target: { value: "Outra Coisa" } });
    await waitFor(() => expect(code.value).toBe("RH"));
  });

  it("renders the manage applications modal in English", () => {
    renderWithIntl(
      <ManageAppsModal departmentCode="DEPT1" open onOpenChange={() => {}} />,
      { locale: "en" },
    );
    expect(screen.getByText("Manage applications")).toBeTruthy();
    expect(
      screen.getByText("There are no applications available"),
    ).toBeTruthy();
  });
});

describe("makeDepartmentSchema", () => {
  it("takes its messages from the translator", () => {
    const schema = makeDepartmentSchema(
      (key) => en.departments.validation[key],
    );
    const result = schema.safeParse({
      code: "a",
      name: "N",
      status: "ACTIVE",
    });
    expect(result.success).toBe(false);
    const messages = result.error?.issues.map((i) => i.message);
    expect(messages).toContain(en.departments.validation.codeMin);
    expect(messages).toContain(en.departments.validation.nameMin);
  });
});

describe("DepartmentListTree search", () => {
  it("shows every item again when the search is cleared", async () => {
    state.current = {
      ...departments,
      data: [
        departments.data[0],
        { ...departments.data[0], id: 2, code: "DEPT2", name: "Marketing" },
      ],
    };
    try {
      renderWithIntl(<DepartmentListTree />, { locale: "en" });
      const search = screen.getByRole("searchbox", {
        name: en.departments.sidebar.searchPlaceholder,
      });
      // The detail pane keeps showing the selected department, so count.
      const finance = () => screen.getAllByText("Finance").length;
      const before = finance();
      fireEvent.change(search, { target: { value: "market" } });
      await waitFor(() => expect(finance()).toBeLessThan(before));
      expect(screen.getAllByText("Marketing").length).toBeGreaterThan(0);
      fireEvent.change(search, { target: { value: "" } });
      await waitFor(() => expect(finance()).toBe(before));
      expect(screen.getAllByText("Marketing").length).toBeGreaterThan(0);
    } finally {
      state.current = departments;
    }
  });
});

describe("DepartmentListTree keyboard tree", () => {
  afterEach(() => {
    state.current = departments;
  });
  const renderNested = () => {
    state.current = nested as never;
    return renderWithIntl(<DepartmentListTree />);
  };

  it("moves with the arrows and marks only parents as expandable", async () => {
    const user = userEvent.setup();
    renderNested();
    const items = () => screen.getAllByRole("row");
    expect(items()).toHaveLength(2);
    expect(items()[0].getAttribute("aria-expanded")).toBe("false");
    expect(items()[1].hasAttribute("aria-expanded")).toBe(false);

    items()[0].focus();
    await user.keyboard("{ArrowRight}");
    expect(items()[0].getAttribute("aria-expanded")).toBe("true");
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Enter}");
    expect(items()[1].getAttribute("aria-selected")).toBe("true");
    expect(items()[1].textContent).toContain("Payroll");
  });

  it("opens matching branches while searching and restores them after", async () => {
    renderNested();
    expect(screen.queryByRole("row", { name: /Payroll/ })).toBeNull();
    const search = screen.getByRole("searchbox");
    fireEvent.change(search, { target: { value: "payroll" } });
    await waitFor(() =>
      expect(screen.getByRole("row", { name: /Payroll/ })).toBeTruthy(),
    );
    fireEvent.change(search, { target: { value: "" } });
    await waitFor(() =>
      expect(screen.queryByRole("row", { name: /Payroll/ })).toBeNull(),
    );
  });

  it("summarises top-level and total counts", () => {
    renderNested();
    expect(
      screen.getByText("2 departamentos (3 com subdepartamentos)"),
    ).toBeTruthy();
  });

  it("shows the nested count together with the inactive count", () => {
    state.current = {
      ...nested,
      data: nested.data.map((d) =>
        d.code === "DEPT2" ? { ...d, status: "INACTIVE" } : d,
      ),
    } as never;
    renderWithIntl(<DepartmentListTree />);
    expect(
      screen.getByText(
        "2 departamentos (3 com subdepartamentos) · 2 ativos · 1 inativos",
      ),
    ).toBeTruthy();
  });

  it("keeps the open branches after a search is cleared", async () => {
    const user = userEvent.setup();
    renderNested();
    screen.getAllByRole("row")[0].focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getAllByRole("row")).toHaveLength(3);
    const search = screen.getByRole("searchbox");
    fireEvent.change(search, { target: { value: "payroll" } });
    await waitFor(() => expect(screen.getAllByRole("row")).toHaveLength(2));
    // Collapsing while searching must not overwrite the saved open branches.
    screen.getAllByRole("row")[0].focus();
    await user.keyboard("{ArrowLeft}");
    fireEvent.change(search, { target: { value: "" } });
    await waitFor(() => expect(screen.getAllByRole("row")).toHaveLength(3));
  });
});
