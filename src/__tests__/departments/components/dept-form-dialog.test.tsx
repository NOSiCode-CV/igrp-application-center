import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const mutation = { mutateAsync: vi.fn(), isPending: false };

vi.mock("@/features/departments/use-departments", () => ({
  useCreateDepartment: () => mutation,
  useUpdateDepartment: () => mutation,
}));

import { DepartmentFormDialog } from "@/features/departments/components/dept-form-dialog";
import pt from "@/i18n/messages/pt.json";

import { renderWithIntl } from "../../helpers/intl";

afterEach(cleanup);

const nameRequired = pt.departments.validation.nameMin;

describe("DepartmentFormDialog validation timing", () => {
  it("shows the required error on blur, not while typing", async () => {
    const user = userEvent.setup();
    renderWithIntl(
      <DepartmentFormDialog open onOpenChange={() => {}} department={null} />,
    );
    const name = screen.getByPlaceholderText(
      pt.departments.form.namePlaceholder,
    );
    const code = screen.getByPlaceholderText(
      pt.departments.form.codePlaceholder,
    );

    await user.click(name);
    await user.tab();
    expect(await screen.findByText(nameRequired)).toBeTruthy();

    // The code field validates itself once on focus (onFocus -> trigger).
    // Typing must not re-validate it: the message stays the one from focus.
    await user.click(code);
    const onFocus = (await screen.findAllByRole("alert")).map(
      (e) => e.textContent,
    );
    await user.keyboard("a");
    const afterTyping = screen.getAllByRole("alert").map((e) => e.textContent);
    expect(afterTyping).toEqual(onFocus);
  });
});
