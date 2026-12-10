import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { toast, mutateAsync } = vi.hoisted(() => ({
  toast: vi.fn(),
  mutateAsync: vi.fn(),
}));

vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  useIGRPToast: () => ({ igrpToast: toast }),
}));
vi.mock("@/features/service-accounts/use-service-accounts", () => ({
  useSetServiceAccountAccess: () => ({ mutateAsync }),
  useAccountBusy: () => false,
}));
vi.mock("@/features/departments/use-departments", () => ({
  useDepartments: () => ({
    data: [{ code: "DEPT_RH", name: "Recursos Humanos" }],
  }),
  useDepartmentPermissions: () => ({
    data: [{ id: 2, name: "RH.write", departmentCode: "DEPT_RH" }],
    isLoading: false,
  }),
}));

import { ServiceAccountPermissionsSection } from "@/features/service-accounts/components/service-account-permissions-section";

import { renderWithIntl } from "../../helpers/intl";

const account = {
  id: "sa1",
  name: "Nightly",
  active: true,
  oauthClientId: "c1",
  clientId: "etl",
  roleIds: [],
  roleCodes: [],
  permissionIds: [],
  permissionNames: [],
};

beforeEach(() => {
  // The design system reports a rejected confirm through reportError; jsdom would fail the run on it.
  globalThis.reportError = vi.fn();
  toast.mockReset();
  mutateAsync.mockReset();
});
afterEach(cleanup);

describe("ServiceAccountPermissionsSection", () => {
  it("a refused permissions save keeps the dialog open", async () => {
    mutateAsync.mockResolvedValue({ success: false, error: "Recusado" });
    renderWithIntl(<ServiceAccountPermissionsSection account={account} />);

    const user = userEvent.setup();
    await user.click(
      screen.getByRole("button", { name: "Adicionar permissão" }),
    );
    await user.click(await screen.findByRole("option", { name: /RH.write/ }));
    await user.click(
      screen.getByRole("button", { name: "Guardar permissões" }),
    );

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "service-accounts.permissions-save",
          type: "error",
          description: "Recusado",
        }),
      ),
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
