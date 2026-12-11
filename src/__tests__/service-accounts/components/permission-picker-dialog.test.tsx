import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  refetch: vi.fn(),
  state: { current: {} as Record<string, unknown> },
}));

vi.mock("@/features/departments/use-departments", () => ({
  useDepartments: () => ({
    data: [{ code: "DEPT_RH", name: "Recursos Humanos" }],
  }),
  useDepartmentPermissions: () => mocks.state.current,
}));

import { PermissionPickerDialog } from "@/features/service-accounts/components/permission-picker-dialog";

import { renderWithIntl } from "../../helpers/intl";

const picker = (onConfirm = vi.fn().mockResolvedValue(undefined)) =>
  renderWithIntl(
    <PermissionPickerDialog
      open
      onOpenChange={() => {}}
      selectedIds={[1]}
      onConfirm={onConfirm}
    />,
  );

describe("PermissionPickerDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.state.current = {
      data: [
        { id: 1, name: "RH.read", departmentCode: "DEPT_RH" },
        { id: 2, name: "RH.write", departmentCode: "DEPT_RH" },
      ],
      isLoading: false,
    };
  });

  it("permission picker explains direct permissions", () => {
    picker();
    expect(
      screen.getByText(
        "As permissões diretas ficam na conta mesmo que lhe retire um perfil. Para facilitar a gestão, dê acesso através de perfis.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /RH.read/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("picker error offers retry", async () => {
    mocks.state.current = {
      data: undefined,
      isLoading: false,
      error: new Error("boom"),
      refetch: mocks.refetch,
    };
    picker();
    await userEvent.click(
      screen.getByRole("button", { name: "Tentar novamente" }),
    );
    expect(mocks.refetch).toHaveBeenCalled();
  });
});
