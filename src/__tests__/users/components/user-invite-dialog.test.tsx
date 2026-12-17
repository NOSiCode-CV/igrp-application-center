// M21: the invite dialog on the design system, department and roles required.

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mutate = vi.fn();
const state = { pending: false, rolesLoading: false };
const rolesByDept: Record<string, { code: string; name: string }[]> = {
  FIN: [
    { code: "ADMIN", name: "Administrador" },
    { code: "READER", name: "Leitor" },
  ],
  HR: [{ code: "RH", name: "Recursos humanos" }],
};

vi.mock("@/features/users/use-users", () => ({
  useInviteUser: () => ({ mutate, isPending: state.pending }),
}));
vi.mock("@/features/departments/use-departments", () => ({
  useDepartments: () => ({
    data: [
      { code: "FIN-AC", name: "Contabilidade", parentCode: "FIN" },
      { code: "FIN", name: "Finanças" },
      { code: "HR", name: "Pessoal" },
    ],
    isLoading: false,
    error: null,
  }),
  useRoles: (code: string) => ({
    data: state.rolesLoading ? undefined : (rolesByDept[code] ?? []),
    isLoading: state.rolesLoading,
    error: null,
  }),
}));

import { UserInviteDialog } from "@/features/users/components/user-invite-dialog";

import { renderWithIntl } from "../../helpers/intl";

beforeEach(() => {
  mutate.mockReset();
  state.pending = false;
  state.rolesLoading = false;
});

const nbsp = (s: string) => s.replace(/\s+/g, " ");

async function pick(trigger: RegExp, option: string) {
  await userEvent.click(screen.getByRole("combobox", { name: trigger }));
  await userEvent.click(await screen.findByText(option));
}

describe("UserInviteDialog (M21)", () => {
  it("uses PT-PT sentence case", () => {
    renderWithIntl(<UserInviteDialog open onOpenChange={() => {}} />);
    expect(screen.getByText("Convidar utilizador")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Enviar convite" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeTruthy();
  });

  it("names a malformed email with the format message", async () => {
    renderWithIntl(<UserInviteDialog open onOpenChange={() => {}} />);
    await userEvent.type(
      screen.getByRole("textbox", { name: /Email/ }),
      "ana@",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar convite" }),
    );
    expect(
      await screen.findByText(
        "Indique um email válido, p. ex. nome@dominio.cv.",
      ),
    ).toBeTruthy();
  });

  it("shows field errors on an empty submit", async () => {
    renderWithIntl(<UserInviteDialog open onOpenChange={() => {}} />);
    const submit = screen.getByRole("button", { name: "Enviar convite" });
    expect(submit).toBeEnabled();
    await userEvent.click(submit);
    // Empty reads «Indique o email.», not the format message.
    expect(await screen.findByText("Indique o email.")).toBeTruthy();
    expect(screen.getByText("Escolha o departamento.")).toBeTruthy();
    expect(mutate).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByPlaceholderText(nbsp("Ex.: nome@organizacao.cv")),
      ),
    );
  });

  it("lists each department under its parent, indented", async () => {
    renderWithIntl(<UserInviteDialog open onOpenChange={() => {}} />);
    await userEvent.click(
      screen.getByRole("combobox", { name: /Departamento/ }),
    );
    const options = await screen.findAllByRole("option");
    expect(options.map((o) => o.textContent)).toEqual([
      "Finanças",
      "Contabilidade",
      "Pessoal",
    ]);
    expect(options[1].style.paddingInlineStart).not.toBe("");
    expect(options[0].style.paddingInlineStart).toBe("");
  });

  it("disables roles until a department is picked", async () => {
    renderWithIntl(<UserInviteDialog open onOpenChange={() => {}} />);
    const roles = screen.getByRole("combobox", { name: /Perfis/ });
    expect(roles).toHaveAttribute("aria-disabled", "true");
    expect(roles).toHaveAccessibleDescription(
      "Escolha primeiro o departamento.",
    );
    await pick(/Departamento/, "Finanças");
    expect(
      screen.getByRole("combobox", { name: /Perfis/ }),
    ).not.toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByText("Escolha primeiro o departamento.")).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar convite" }),
    );
    expect(
      await screen.findByText("Escolha pelo menos um perfil."),
    ).toBeTruthy();
  });

  it("sends department, roles and locale", async () => {
    renderWithIntl(<UserInviteDialog open onOpenChange={() => {}} />);
    await userEvent.type(
      screen.getByPlaceholderText(nbsp("Ex.: nome@organizacao.cv")),
      "ana@example.com",
    );
    await pick(/Departamento/, "Finanças");
    await userEvent.click(screen.getByRole("combobox", { name: /Perfis/ }));
    const list = await screen.findByRole("listbox");
    await userEvent.click(within(list).getByText("Leitor"));
    await userEvent.keyboard("{Escape}");
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar convite" }),
    );
    await waitFor(() => expect(mutate).toHaveBeenCalledTimes(1));
    expect(mutate.mock.calls[0]?.[0]).toEqual({
      user: {
        email: "ana@example.com",
        departmentCode: "FIN",
        roles: ["READER"],
        locale: "pt",
      },
    });
  });

  it("labels the pending button «A enviar…»", () => {
    state.pending = true;
    renderWithIntl(<UserInviteDialog open onOpenChange={() => {}} />);
    expect(screen.getByRole("button", { name: /A enviar…/ })).toBeTruthy();
  });

  it("does not say the department has no roles while they load", async () => {
    state.rolesLoading = true;
    renderWithIntl(<UserInviteDialog open onOpenChange={() => {}} />);
    await pick(/Departamento/, "Finanças");
    expect(screen.queryByText(/ainda não tem perfis/)).toBeNull();
  });

  it("sends the locale the inviter chose", async () => {
    renderWithIntl(<UserInviteDialog open onOpenChange={() => {}} />);
    await userEvent.type(
      screen.getByPlaceholderText(nbsp("Ex.: nome@organizacao.cv")),
      "ana@example.com",
    );
    await pick(/Departamento/, "Finanças");
    await userEvent.click(screen.getByRole("combobox", { name: /Perfis/ }));
    await userEvent.click(
      within(await screen.findByRole("listbox")).getByText("Leitor"),
    );
    await userEvent.keyboard("{Escape}");
    await pick(/Idioma do email/, "Français");
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar convite" }),
    );
    await waitFor(() => expect(mutate).toHaveBeenCalledTimes(1));
    expect(mutate.mock.calls[0]?.[0].user.locale).toBe("fr");
  });
});
