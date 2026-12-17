import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  toast: vi.fn(),
  save: vi.fn(),
  refetch: vi.fn(),
  rolesState: { current: {} as Record<string, unknown> },
}));

vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  useIGRPToast: () => ({ igrpToast: mocks.toast }),
}));
vi.mock("@/features/departments/use-departments", () => ({
  useDepartments: () => ({
    data: [{ code: "DEPT_RH", name: "Recursos Humanos" }],
  }),
  useRoles: () => mocks.rolesState.current,
}));
vi.mock("@/features/service-accounts/use-service-accounts", () => ({
  useAccountBusy: () => false,
  useSetServiceAccountAccess: () => ({ mutateAsync: mocks.save }),
}));

import { RolePickerDialog } from "@/features/service-accounts/components/role-picker-dialog";
import { ServiceAccountRolesSection } from "@/features/service-accounts/components/service-account-roles-section";

import { renderWithIntl } from "../../helpers/intl";

const ROLES = [
  { id: 1, code: "RH_GESTOR", name: "Gestor", departmentCode: "DEPT_RH" },
  { id: 2, code: "RH_FORMADOR", name: "Formador", departmentCode: "DEPT_RH" },
  {
    id: 3,
    code: "DEPT_IGRP.superadmin",
    name: "Superadmin",
    departmentCode: "DEPT_IGRP",
  },
];

const picker = (onConfirm = vi.fn().mockResolvedValue(undefined)) =>
  renderWithIntl(
    <RolePickerDialog
      accountName="Nightly ETL"
      open
      onOpenChange={() => {}}
      selectedIds={[1]}
      onConfirm={onConfirm}
    />,
  );

describe("RolePickerDialog", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rolesState.current = { data: ROLES, isLoading: false };
  });

  it("is the user dialog's M22: titled with the account, roles by name", () => {
    picker();
    expect(
      screen.getByRole("dialog", { name: "Atribuir perfis a Nightly ETL" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: /Formador/ }),
    ).toBeInTheDocument();
  });

  it("role picker locks roles the account already has", () => {
    picker();
    const gestor = screen.getByRole("option", { name: /Gestor/ });
    expect(gestor).toHaveAttribute("aria-selected", "true");
    expect(gestor).toHaveAttribute("aria-disabled", "true");
    expect(gestor).toHaveTextContent("Já atribuído");
  });

  it("does not offer the superadmin role", () => {
    picker();
    expect(screen.queryByText(/superadmin/)).not.toBeInTheDocument();
  });

  it("picker error offers retry and a precise empty text", async () => {
    mocks.rolesState.current = {
      data: undefined,
      isLoading: false,
      error: new Error("boom"),
      refetch: mocks.refetch,
    };
    const user = userEvent.setup();
    const view = picker();
    expect(
      screen.getByText("Não foi possível carregar a lista."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(mocks.refetch).toHaveBeenCalled();
    view.unmount();
    mocks.rolesState.current = { data: [], isLoading: false };
    picker();
    expect(
      screen.getByText("Este departamento não tem perfis."),
    ).toBeInTheDocument();
  });

  it("keeps the dialog open and toasts when the save is rejected", async () => {
    mocks.save.mockResolvedValue({ success: false, error: "nope" });
    // The DS reports the rejected onConfirm via reportError.
    vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
    const user = userEvent.setup();
    renderWithIntl(
      <ServiceAccountRolesSection
        account={{ id: "sa1", name: "Conta", roleIds: [1] } as never}
        roles={[]}
        isLoading={false}
        isError={false}
        onRetry={() => {}}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Atribuir perfil" }));
    await user.click(screen.getByRole("option", { name: /Formador/ }));
    await user.click(
      screen.getByRole("button", { name: "Atribuir perfis", hidden: true }),
    );
    await waitFor(() =>
      expect(mocks.toast).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "service-accounts.roles-save",
          type: "error",
        }),
      ),
    );
    expect(
      screen.getByRole("option", { name: /Formador/ }),
    ).toBeInTheDocument();
  });
});

// Board T17 and R28: the account's roles read by name, grouped by department name.
describe("ServiceAccountRolesSection", () => {
  it("lists roles and their department by name, never by code", () => {
    renderWithIntl(
      <ServiceAccountRolesSection
        account={{ id: "sa1", name: "Conta", roleIds: [1] } as never}
        roles={[{ ...ROLES[0], permissions: ["a", "b"] }] as never}
        isLoading={false}
        isError={false}
        onRetry={() => {}}
      />,
    );
    expect(screen.getByText("Recursos Humanos")).toBeInTheDocument();
    expect(screen.getByText("Gestor")).toBeInTheDocument();
    expect(screen.queryByText("RH_GESTOR")).toBeNull();
    expect(screen.queryByText("DEPT_RH")).toBeNull();
  });
});
