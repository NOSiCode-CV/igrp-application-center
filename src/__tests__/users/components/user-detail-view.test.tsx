import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { UserDetailView } from "@/features/users/components/user-detail-view";

import { IntlWrapper } from "../../helpers/intl";

const toast = vi.hoisted(() => vi.fn());
const crumbs = vi.hoisted(() => vi.fn());
const updateUser = vi.fn().mockResolvedValue({ success: true });
const state = {
  user: { id: "u1", name: "Ana Lopes", email: "ana@x.cv", status: "ACTIVE" },
  currentId: "other",
  isError: false,
  isPending: false,
};

vi.mock("@/features/users/use-users", () => ({
  useUser: () => ({
    data: state.isPending || state.isError ? undefined : state.user,
    isPending: state.isPending,
    isError: state.isError,
    error: null,
    refetch: vi.fn(),
  }),
  useCurrentUser: () => ({ data: { id: state.currentId } }),
  useUpdateUser: () => ({ mutateAsync: updateUser }),
  useUpdateUserStatus: () => ({
    mutateAsync: vi.fn().mockResolvedValue({ success: true }),
    isPending: false,
  }),
}));
vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  useIGRPToast: () => ({ igrpToast: toast }),
}));
vi.mock("@igrp/framework-next-ui", async () => ({
  ...(await vi.importActual<object>("@igrp/framework-next-ui")),
  IGRPPageBreadcrumbs: (props: unknown) => {
    crumbs(props);
    return null;
  },
}));
vi.mock("@/features/files/use-files", () => ({
  useFiles: () => ({ data: undefined, isLoading: false }),
  useUploadPublicFiles: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock("@/features/users/components/user-role-list", () => ({
  default: () => <div data-testid="role-list" />,
}));
vi.mock("@/features/departments/components/dept-list-simple-container", () => ({
  DepartmentListSimple: () => null,
}));
vi.mock("@/features/users/components/user-applications", () => ({
  default: () => null,
}));
vi.mock("@/features/users/components/user-signature", () => ({
  default: () => null,
}));
vi.mock("@/features/users/components/user-audit-tab", () => ({
  UserAuditLogTab: () => null,
}));
vi.mock("@/features/users/components/user-metadata-panel", () => ({
  UserMetadataPanel: () => null,
}));
vi.mock("@/features/users/components/user-sessions-tab", () => ({
  UserSessionsTab: () => null,
}));

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      <IntlWrapper>{children}</IntlWrapper>
    </QueryClientProvider>
  );
}

describe("UserDetailView", () => {
  beforeEach(() => {
    state.currentId = "other";
    state.isError = false;
    state.isPending = false;
    updateUser.mockClear();
    toast.mockClear();
    state.user = { ...state.user, name: "Ana Lopes", email: "ana@x.cv" };
  });

  it("shows back link, name, status and one h1", () => {
    render(<UserDetailView id="u1" />, { wrapper });
    expect(
      screen.getByRole("link", { name: "Voltar a Utilizadores" }),
    ).toHaveAttribute("href", "/settings/users");
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent("Ana Lopes");
    expect(screen.getByText("Ativo")).toBeInTheDocument();
  });

  it("user detail breadcrumb shows the name", () => {
    render(<UserDetailView id="u1" />, { wrapper });
    expect(crumbs).toHaveBeenCalledWith({
      items: [
        { label: "Definições", href: "/settings" },
        { label: "Utilizadores", href: "/settings/users" },
        { label: "Ana Lopes", href: "/settings/users/u1" },
      ],
    });
  });

  it("more actions hold copy email and deactivate", async () => {
    render(<UserDetailView id="u1" />, { wrapper });
    await userEvent.click(screen.getByRole("button", { name: /mais ações/i }));
    const menu = await screen.findByRole("menu");
    expect(
      within(menu).getByRole("menuitem", { name: "Copiar email" }),
    ).toBeInTheDocument();
    await userEvent.click(
      within(menu).getByRole("menuitem", { name: "Desativar utilizador" }),
    );
    expect(screen.getByRole("alertdialog")).toHaveTextContent(
      "Desativar Ana Lopes?",
    );
  });

  it("offers no deactivate for the signed-in user", async () => {
    state.currentId = "u1";
    render(<UserDetailView id="u1" />, { wrapper });
    await userEvent.click(screen.getByRole("button", { name: /mais ações/i }));
    const menu = await screen.findByRole("menu");
    expect(
      within(menu).queryByRole("menuitem", { name: "Desativar utilizador" }),
    ).not.toBeInTheDocument();
  });

  it("avatar button names the action", () => {
    render(<UserDetailView id="u1" />, { wrapper });
    expect(
      screen.getByRole("button", { name: "Alterar fotografia de Ana Lopes" }),
    ).toBeInTheDocument();
  });

  it("empty name shows a linked error", async () => {
    render(<UserDetailView id="u1" />, { wrapper });
    await userEvent.click(screen.getByRole("button", { name: /editar nome/i }));
    const input = screen.getByRole("textbox", { name: /nome/i });
    await userEvent.clear(input);
    await userEvent.keyboard("{Enter}");
    const error = await screen.findByText("Indique o nome.");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toBe(error.id);
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("saves the trimmed name", async () => {
    render(<UserDetailView id="u1" />, { wrapper });
    await userEvent.click(screen.getByRole("button", { name: /editar nome/i }));
    const input = screen.getByRole("textbox", { name: /nome/i });
    await userEvent.clear(input);
    await userEvent.type(input, "  Nova Ana  {Enter}");
    await waitFor(() =>
      expect(updateUser).toHaveBeenCalledWith({
        id: "u1",
        patch: { name: "Nova Ana" },
      }),
    );
  });

  it("keeps the back link and one h1 when the load fails", () => {
    state.isError = true;
    render(<UserDetailView id="u1" />, { wrapper });
    expect(
      screen.getByRole("link", { name: "Voltar a Utilizadores" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("falls back to N/A when the user has no name and no email", () => {
    state.user = { ...state.user, name: "", email: "" };
    render(<UserDetailView id="u1" />, { wrapper });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("N/A");
  });

  it.each([
    ["success", undefined, "success"],
    ["failure", new Error("denied"), "error"],
  ])("copy email %s toasts %s", async (_n, err, type) => {
    const writeText = vi.fn(() =>
      err ? Promise.reject(err) : Promise.resolve(),
    );
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    render(<UserDetailView id="u1" />, { wrapper });
    await userEvent.click(screen.getByRole("button", { name: /mais ações/i }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Copiar email" }),
    );
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(expect.objectContaining({ type })),
    );
    expect(writeText).toHaveBeenCalledWith("ana@x.cv");
  });
});
