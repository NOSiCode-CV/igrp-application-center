import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { UserProfileEditableName } from "@/features/users/components/user-profile-editable-name";

import { renderWithIntl } from "../../helpers/intl";

describe("UserProfileEditableName a11y", () => {
  it("the name field is labelled", async () => {
    renderWithIntl(<UserProfileEditableName name="Ana" onSave={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Editar nome" }));
    expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue("Ana");
  });

  it("editing shows cancel and save", async () => {
    renderWithIntl(<UserProfileEditableName name="Ana" onSave={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Editar nome" }));
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Guardar perfil" }),
    ).toBeVisible();
  });

  it("the pencil wraps on small screens", () => {
    renderWithIntl(<UserProfileEditableName name="Ana" onSave={vi.fn()} />);
    const box = screen.getByRole("heading", { level: 1 }).parentElement;
    expect(box).toHaveClass("min-w-0", "flex-wrap");
  });
});
