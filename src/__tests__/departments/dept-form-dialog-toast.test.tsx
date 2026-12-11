import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const { igrpToast, mutation } = vi.hoisted(() => ({
  igrpToast: vi.fn(),
  mutation: { mutateAsync: vi.fn(), isPending: false },
}));

vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  useIGRPToast: () => ({ igrpToast }),
}));

vi.mock("@/features/departments/use-departments", () => ({
  useCreateDepartment: () => mutation,
  useUpdateDepartment: () => mutation,
}));

import { DepartmentFormDialog } from "@/features/departments/components/dept-form-dialog";
import pt from "@/i18n/messages/pt.json";

import { renderWithIntl } from "../helpers/intl";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("DepartmentFormDialog toasts", () => {
  it("reuses one toast id for every attempt of the same action", async () => {
    const user = userEvent.setup();
    mutation.mutateAsync
      .mockResolvedValueOnce({ success: false, error: "boom" })
      .mockResolvedValueOnce({ success: false, error: "boom" })
      .mockResolvedValueOnce({ success: true });
    renderWithIntl(
      <DepartmentFormDialog open onOpenChange={() => {}} department={null} />,
    );
    await user.type(
      screen.getByPlaceholderText(pt.departments.form.namePlaceholder),
      "Recursos Humanos",
    );
    const save = screen.getByRole("button", {
      name: pt.departments.form.submitCreate,
    });

    for (let attempt = 1; attempt <= 3; attempt++) {
      await user.click(save);
      await waitFor(() => expect(igrpToast).toHaveBeenCalledTimes(attempt));
    }

    const calls = igrpToast.mock.calls.map(([arg]) => arg);
    expect(calls.map((c) => c.type)).toEqual(["error", "error", "success"]);
    expect(calls.map((c) => c.id)).toEqual([
      "departments.create",
      "departments.create",
      "departments.create",
    ]);
  });
});
