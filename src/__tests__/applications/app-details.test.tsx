import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const searchParamsStore = vi.hoisted(() => ({
  current: new URLSearchParams(),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/settings/applications/APP",
  useSearchParams: () => searchParamsStore.current,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

const crumbs = vi.hoisted(() => vi.fn());
vi.mock("@igrp/framework-next-ui", async () => ({
  ...(await vi.importActual<object>("@igrp/framework-next-ui")),
  IGRPPageBreadcrumbs: (props: unknown) => {
    crumbs(props);
    return null;
  },
}));

const state = vi.hoisted(() => ({
  app: {
    code: "APP",
    name: "Recursos humanos",
    type: "INTERNAL",
    status: "ACTIVE",
    slug: "rh",
    owner: "Ana",
  } as Record<string, unknown> | undefined,
  error: null as unknown,
}));
vi.mock("@/features/applications/use-applications", () => ({
  useApplicationByCode: () => ({
    data: state.app,
    isLoading: false,
    error: state.error,
    refetch: vi.fn(),
  }),
  useUpdateApplication: () => ({ mutateAsync: vi.fn() }),
  useDeleteApplication: () => ({ mutateAsync: vi.fn() }),
  useMenus: () => ({ data: [{ code: "a" }, { code: "b" }, { code: "c" }] }),
}));
vi.mock("@/features/users/use-users", () => ({
  useRegisterCurrentUserApplicationAccess: () => ({ mutate: vi.fn() }),
}));
vi.mock("@/features/files/use-files", () => ({
  useFiles: () => ({ data: undefined, isLoading: false }),
  useUploadPublicFiles: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/features/menus/components/menu-list", () => ({
  MenuList: () => <div data-testid="menu-list" />,
}));
vi.mock("@/features/applications/components/application-form-dialog", () => ({
  ApplicationFormDialog: ({ open }: { open: boolean }) =>
    open ? <div role="dialog" aria-label="Editar aplicação" /> : null,
}));

import { ApplicationDetails } from "@/features/applications/components/app-details";

import { IntlWrapper } from "../helpers/intl";

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      <IntlWrapper>{children}</IntlWrapper>
    </QueryClientProvider>
  );
}

describe("ApplicationDetails", () => {
  beforeEach(() => {
    searchParamsStore.current = new URLSearchParams();
    state.app = {
      code: "APP",
      name: "Recursos humanos",
      type: "INTERNAL",
      status: "ACTIVE",
      slug: "rh",
      owner: "Ana",
    };
    state.error = null;
    crumbs.mockClear();
  });

  it("a plain Error on load shows the generic text, not its message", () => {
    state.app = undefined;
    state.error = new Error("TypeError: Failed to fetch");
    render(<ApplicationDetails code="APP" />, { wrapper });
    expect(screen.getByText("Ocorreu um erro. Tente novamente.")).toBeTruthy();
    expect(screen.queryByText(/Failed to fetch/)).toBeNull();
  });

  it("detail page has one heading and one way back", () => {
    render(<ApplicationDetails code="APP" />, { wrapper });
    expect(
      screen.getByRole("link", { name: "Voltar a Aplicações" }),
    ).toHaveAttribute("href", "/settings/applications");
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent("Recursos humanos");
    expect(screen.getAllByText("Interna").length).toBeGreaterThan(0);
  });

  it("tabs are links with the menu count", () => {
    render(<ApplicationDetails code="APP" />, { wrapper });
    const nav = screen.getByRole("navigation", { name: "" });
    expect(within(nav).getByRole("link", { name: /Detalhes/ })).toHaveAttribute(
      "href",
      "?tab=details",
    );
    const menus = within(nav).getByRole("link", { name: /Menus/ });
    expect(menus).toHaveAttribute("href", "?tab=menus");
    expect(menus).toHaveTextContent("3");
    expect(screen.queryByTestId("menu-list")).not.toBeInTheDocument();
  });

  it("?tab=menus shows the menu list", () => {
    searchParamsStore.current = new URLSearchParams("tab=menus");
    render(<ApplicationDetails code="APP" />, { wrapper });
    expect(screen.getByTestId("menu-list")).toBeInTheDocument();
  });

  it("the tab changes at once, before the URL", async () => {
    render(<ApplicationDetails code="APP" />, { wrapper });
    const menus = screen.getByRole("link", { name: /Menus/ });
    await userEvent.click(menus);
    expect(menus).toHaveAttribute("data-selected");
  });

  it("breadcrumb shows the application name", () => {
    render(<ApplicationDetails code="APP" />, { wrapper });
    expect(crumbs).toHaveBeenCalledWith({
      items: [
        { label: "Definições", href: "/settings" },
        { label: "Aplicações", href: "/settings/applications" },
        { label: "Recursos humanos", href: "/settings/applications/APP" },
      ],
    });
  });

  it("edit opens the form dialog", async () => {
    render(<ApplicationDetails code="APP" />, { wrapper });
    await userEvent.click(screen.getByRole("button", { name: "Editar" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  // Board M28: delete sits in the header's ⋯ menu and opens the typed confirmation.
  it("offers Eliminar in the header menu, with the typed confirmation", async () => {
    render(<ApplicationDetails code="APP" />, { wrapper });
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Mais ações" }));
    await user.click(await screen.findByRole("menuitem", { name: /Eliminar/ }));
    expect(
      await screen.findByRole("alertdialog", { name: /Eliminar a aplicação/ }),
    ).toBeInTheDocument();
  });

  it("system apps cannot be edited", () => {
    state.app = { ...state.app, type: "SYSTEM" };
    render(<ApplicationDetails code="APP" />, { wrapper });
    expect(
      screen.queryByRole("button", { name: "Editar" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Alterar imagem da aplicação" }),
    ).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Mais ações" }),
    ).not.toBeInTheDocument();
  });
});
