import type { IGRPUserDTO } from "@igrp/platform-access-management-client-ts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { UserStatusToggle } from "@/features/users/components/user-status-toggle";

import { IntlWrapper } from "../../helpers/intl";

const mutateAsync = vi.fn().mockResolvedValue({ success: true });

vi.mock("@/features/users/use-users", () => ({
  useUpdateUserStatus: () => ({ mutateAsync, isPending: false }),
}));

vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  IGRPButton: ({
    children,
    onClick,
  }: {
    children?: React.ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  IGRPIcon: () => null,
  AlertDialog: ({
    open,
    children,
  }: {
    open?: boolean;
    children?: React.ReactNode;
  }) => (open ? <div>{children}</div> : null),
  AlertDialogContent: ({ children }: { children?: React.ReactNode }) => (
    <div role="dialog">{children}</div>
  ),
  AlertDialogHeader: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  AlertDialogTitle: ({ children }: { children?: React.ReactNode }) => (
    <h2>{children}</h2>
  ),
  AlertDialogDescription: ({ children }: { children?: React.ReactNode }) => (
    <p>{children}</p>
  ),
  AlertDialogFooter: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  useIGRPToast: () => ({ igrpToast: vi.fn() }),
  cn: (...c: string[]) => c.filter(Boolean).join(" "),
}));

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      <IntlWrapper>{children}</IntlWrapper>
    </QueryClientProvider>
  );
}

const ana = (status: string) =>
  ({ id: "u1", name: "Ana Lopes", status }) as unknown as IGRPUserDTO;

describe("UserStatusToggle", () => {
  it("invokes updateStatus with INACTIVE when toggling an active user", async () => {
    render(<UserStatusToggle user={ana("ACTIVE")} />, { wrapper });

    await userEvent.click(screen.getByRole("button", { name: /desativar/i }));

    const dialog = screen.getByRole("alertdialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Desativar utilizador" }),
    );

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({ id: "u1", value: "INACTIVE" });
    });
  });

  it("deactivate names the user and the consequence", async () => {
    render(<UserStatusToggle user={ana("ACTIVE")} />, { wrapper });
    await userEvent.click(screen.getByRole("button", { name: /desativar/i }));
    const dialog = screen.getByRole("alertdialog");
    expect(
      within(dialog).getByText("Desativar Ana Lopes?"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "O utilizador deixa de poder entrar na plataforma. As atribuições de perfil são mantidas e pode reativar a conta mais tarde.",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Desativar utilizador" }),
    ).toBeInTheDocument();
  });

  it("activate uses the primary action", async () => {
    render(<UserStatusToggle user={ana("INACTIVE")} />, { wrapper });
    await userEvent.click(screen.getByRole("button", { name: /ativar/i }));
    const dialog = screen.getByRole("alertdialog");
    expect(within(dialog).getByText("Ativar Ana Lopes?")).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "O utilizador volta a poder entrar com os perfis que já tinha.",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Ativar utilizador" }),
    ).toBeInTheDocument();
  });

  it("keeps the dialog open when the update fails", async () => {
    const reportError = vi.fn();
    vi.stubGlobal("reportError", reportError);
    mutateAsync.mockRejectedValueOnce(new Error("boom"));
    render(<UserStatusToggle user={ana("ACTIVE")} />, { wrapper });
    await userEvent.click(screen.getByRole("button", { name: /desativar/i }));
    await userEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Desativar utilizador",
      }),
    );
    await waitFor(() => expect(reportError).toHaveBeenCalled());
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
