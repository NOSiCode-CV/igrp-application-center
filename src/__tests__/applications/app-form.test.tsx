import type { ApplicationDTO } from "@igrp/platform-access-management-client-ts";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const { igrpToast, create, update, push } = vi.hoisted(() => ({
  push: vi.fn(),
  igrpToast: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  useIGRPToast: () => ({ igrpToast }),
}));
vi.mock("@/features/applications/use-applications", () => ({
  useCreateApplication: () => ({ mutateAsync: create }),
  useUpdateApplication: () => ({ mutateAsync: update }),
}));

import { ApplicationFormDialog } from "@/features/applications/components/application-form-dialog";

import { renderWithIntl } from "../helpers/intl";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const existing = {
  id: 1,
  code: "RH_PESSOAL",
  name: "Recursos humanos",
  type: "INTERNAL",
  slug: "/apps/rh",
  status: "ACTIVE",
} as unknown as ApplicationDTO;

describe("new application dialog", () => {
  it("names the dialog, marks required fields and shows the code hint", async () => {
    const user = userEvent.setup();
    renderWithIntl(<ApplicationFormDialog open onOpenChange={() => {}} />);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAccessibleName("Nova aplicação");
    expect(dialog).toHaveAccessibleDescription(
      "Os utilizadores abrem a aplicação a partir da página inicial. O código não pode ser alterado depois.",
    );
    const name = screen.getByLabelText(/^Nome/);
    const code = screen.getByLabelText(/^Código/);
    expect(name).toHaveAttribute("aria-required", "true");
    expect(code).toHaveAttribute("aria-required", "true");
    expect(code).toHaveAttribute("placeholder", "Ex.: APP_CENTER");

    await user.type(code, "x");
    await user.clear(code);
    await user.tab();
    expect(await screen.findByText("Indique o código.")).toBeTruthy();

    await user.type(code, "RH_PESSOAL");
    await user.click(screen.getByRole("button", { name: "Criar aplicação" }));
    expect(await screen.findByText("Indique o nome.")).toBeTruthy();
  });

  it("offers Interna and Externa and has a Cancelar button without icon", async () => {
    const user = userEvent.setup();
    renderWithIntl(<ApplicationFormDialog open onOpenChange={() => {}} />);
    const type = screen.getByRole("combobox", { name: /^Tipo/ });
    expect(type).toHaveTextContent("Interna");
    await user.click(type);
    expect(await screen.findByRole("option", { name: "Externa" })).toBeTruthy();
    expect(screen.queryByRole("option", { name: "Interno" })).toBeNull();
    await user.keyboard("{Escape}");
    const cancel = screen.getByRole("button", { name: "Cancelar" });
    expect(cancel.querySelector("svg")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Criar aplicação" }),
    ).toBeTruthy();
  });
});

describe("edit application dialog", () => {
  it("locks the code and offers Guardar alterações", () => {
    renderWithIntl(
      <ApplicationFormDialog
        open
        onOpenChange={() => {}}
        application={existing}
      />,
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAccessibleName("Editar aplicação");
    expect(dialog).toHaveAccessibleDescription(
      "Os utilizadores abrem a aplicação a partir da página inicial.",
    );
    const code = screen.getByLabelText(/^Código/);
    expect(code).toHaveAttribute("aria-disabled", "true");
    expect(code).toHaveAttribute("readonly");
    expect(
      within(dialog).getByText("O código não muda depois de criado."),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Guardar alterações" }),
    ).toBeTruthy();
  });
});

describe("slug help", () => {
  it("explains the path of an internal application", () => {
    renderWithIntl(<ApplicationFormDialog open onOpenChange={() => {}} />);
    expect(
      screen.getByText(
        "Caminho da aplicação neste portal, p. ex. /apps/relatorios.",
      ),
    ).toBeTruthy();
  });
});

describe("a refused save", () => {
  it("keeps the dialog open and toasts the error with the fixed id", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    update.mockResolvedValue({ success: false, error: "boom" });
    renderWithIntl(
      <ApplicationFormDialog
        open
        onOpenChange={onOpenChange}
        application={existing}
      />,
    );
    const name = screen.getByLabelText(/^Nome/);
    await user.type(name, " 2");
    await user.click(
      screen.getByRole("button", { name: "Guardar alterações" }),
    );
    await waitFor(() =>
      expect(igrpToast).toHaveBeenCalledWith(
        expect.objectContaining({ id: "applications.update", type: "error" }),
      ),
    );
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});

describe("a refused create", () => {
  it("keeps the dialog open, toasts the error and does not navigate", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    create.mockResolvedValue({ success: false, error: "Código já existe" });
    renderWithIntl(<ApplicationFormDialog open onOpenChange={onOpenChange} />);
    await user.type(screen.getByLabelText(/^Nome/), "Recursos humanos");
    await user.type(screen.getByLabelText(/^Código/), "RH_PESSOAL");
    await user.type(screen.getByLabelText(/^Slug/), "/apps/rh");
    await user.click(screen.getByRole("button", { name: "Criar aplicação" }));
    await waitFor(() =>
      expect(igrpToast).toHaveBeenCalledWith(
        expect.objectContaining({ id: "applications.create", type: "error" }),
      ),
    );
    expect(igrpToast).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: "success" }),
    );
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});

describe("description counter", () => {
  it("shows the counter and stops at 255 characters", async () => {
    renderWithIntl(<ApplicationFormDialog open onOpenChange={() => {}} />);
    const field = screen.getByLabelText(/^Descrição/);
    const counter = document.getElementById("description-counter");
    expect(counter).toHaveTextContent(/0\s*\/.*255/);
    await userEvent.click(field);
    await userEvent.paste("x".repeat(300));
    expect(field).toHaveValue("x".repeat(255));
    expect(counter).toHaveAttribute("data-level", "limit");
  });
});
