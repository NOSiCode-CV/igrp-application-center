import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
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
  useRoles: () => emptyQuery,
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

// jsdom has no layout: answer `(min-width: Npx)` from a width chosen per test.
const originalMatchMedia = window.matchMedia;
function setWidth(width: number) {
  window.matchMedia = ((query: string) => {
    const min = Number(/min-width:\s*(\d+)px/.exec(query)?.[1] ?? 0);
    return {
      matches: width >= min,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
  }) as never;
}
// Wide by default: the tree column is open without a click.
beforeEach(() => setWidth(1280));
afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

describe("DepartmentListTree", () => {
  it("renders in Portuguese by default", () => {
    renderWithIntl(<DepartmentListTree />);
    expect(screen.getAllByText("Novo departamento").length).toBeGreaterThan(0);
    expect(screen.getByText("Sem descrição")).toBeTruthy();
    // T10: the page header names the area and holds the primary action.
    expect(
      screen.getByRole("heading", { level: 1, name: "Departamentos" }),
    ).toBeTruthy();
    expect(
      screen.getByText("Os departamentos agrupam perfis, permissões e menus."),
    ).toBeTruthy();
  });

  it("renders in English", () => {
    renderWithIntl(<DepartmentListTree />, { locale: "en" });
    expect(screen.getAllByText("Departments").length).toBeGreaterThan(0);
    expect(screen.getAllByText("New department").length).toBeGreaterThan(0);
    expect(screen.getAllByPlaceholderText("Search department…").length).toBe(1);
    expect(screen.getByText("1 department")).toBeTruthy();
    expect(screen.getByText("No description")).toBeTruthy();
    expect(screen.getByText("New subdepartment")).toBeTruthy();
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
    expect(main?.textContent).toContain(
      en.departments.empty.sidebarEmpty.title,
    );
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
    expect(screen.getByText("New department")).toBeTruthy();
    expect(screen.getByPlaceholderText("e.g. Finance")).toBeTruthy();
    expect(screen.getByText("Create and add another")).toBeTruthy();
  });

  it("suggests a code from the name until the code is edited", async () => {
    renderWithIntl(
      <DepartmentFormDialog open onOpenChange={() => {}} department={null} />,
      { locale: "en" },
    );
    const name = screen.getByPlaceholderText("e.g. Finance");
    const code = screen.getByPlaceholderText(
      "e.g. DEPT_FINANCE",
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
      <ManageAppsModal
        departmentCode="DEPT1"
        departmentName="Finance"
        open
        onOpenChange={() => {}}
      />,
      { locale: "en" },
    );
    expect(screen.getByText("Applications of Finance")).toBeTruthy();
    expect(
      screen.getByText(en.departments.manageApps.description),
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
        "2 departamentos (3 com subdepartamentos) · 2 ativos · 1 inativo",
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

describe("DepartmentListTree responsive panel", () => {
  afterEach(() => {
    state.current = departments;
  });

  it("opens one panel and closes it on select when narrow", async () => {
    setWidth(700);
    state.current = nested as never;
    const user = userEvent.setup();
    renderWithIntl(<DepartmentListTree />);
    const button = screen.getByRole("button", { name: /Departamentos$/ });
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(button);
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    await user.click(screen.getByRole("row", { name: /Marketing/ }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("names the current department and opens a drawer on a phone (O1)", async () => {
    setWidth(375);
    state.current = nested as never;
    const user = userEvent.setup();
    renderWithIntl(<DepartmentListTree />);
    // The phone label is the department; the «Departamentos» one is hidden by CSS under 640 px.
    const button = screen.getByRole("button", {
      name: /^Departamento\s*Finance/,
    });
    expect(button.className).toContain("w-full");
    await user.click(button);
    const drawer = screen.getByRole("dialog");
    expect(drawer.className).toContain("max-sm:h-[78dvh]");
    expect(drawer.getAttribute("data-vaul-drawer-direction")).toBe("bottom");
  });

  it("keeps the tree column open on select when wide", async () => {
    setWidth(1280);
    state.current = nested as never;
    const user = userEvent.setup();
    renderWithIntl(<DepartmentListTree />);
    expect(screen.getByRole("treegrid")).toBeTruthy();
    await user.click(screen.getByRole("row", { name: /Marketing/ }));
    expect(screen.getByRole("treegrid")).toBeTruthy();
  });

  it("puts the toggle button on its own row above the panel", () => {
    renderWithIntl(<DepartmentListTree />);
    const button = screen.getByRole("button", { name: /Departamentos$/ });
    const aside = screen.getByRole("complementary");
    // The row that holds the panel and the detail must not hold the button.
    expect(aside.parentElement?.contains(button)).toBe(false);
    expect(button.parentElement?.contains(aside)).toBe(true);
  });

  it("changes the tab without a server round trip", async () => {
    setWidth(1280);
    const user = userEvent.setup();
    renderWithIntl(<DepartmentListTree />);
    const tab = screen.getByRole("tab", { name: "Permissões" });
    await user.click(tab);
    expect(tab.getAttribute("aria-selected")).toBe("true");
    expect(replace).not.toHaveBeenCalled();
  });

  it("shows the empty state of the board", () => {
    setWidth(1280);
    state.current = emptyQuery as never;
    renderWithIntl(<DepartmentListTree />);
    expect(screen.getAllByText("Ainda não há departamentos").length).toBe(1);
    expect(
      screen.getByText(
        "Os departamentos agrupam perfis e permissões. Crie o primeiro para começar.",
      ),
    ).toBeTruthy();
    expect(
      screen.getAllByRole("button", { name: "Novo departamento" }).length,
    ).toBeGreaterThan(0);
  });

  it("announces loading to screen readers", () => {
    state.current = { data: undefined, isLoading: true, error: null } as never;
    renderWithIntl(<DepartmentListTree />);
    expect(screen.getByRole("status").textContent).toBeTruthy();
  });
});
