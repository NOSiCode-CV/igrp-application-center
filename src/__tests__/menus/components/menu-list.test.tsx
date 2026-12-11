// Moving a menu up or down runs the same reorder as the drag end: the same
// update mutation, the same toast.

import type { ApplicationDTO } from "@igrp/platform-access-management-client-ts";
import { afterEach, describe, expect, it, vi } from "vitest";

// Plain elements stand in for the parts of the design system that pull the
// whole lucide icon set through vitest's transform.
vi.mock("@igrp/igrp-framework-react-design-system", async () => {
  const { createElement } = await import("react");
  type Props = Record<string, unknown> & { children?: unknown };
  const NON_DOM_PROPS = new Set([
    "asChild",
    "variant",
    "size",
    "align",
    "showIcon",
    "iconName",
  ]);
  const box =
    (tag: string) =>
    ({ children, ...rest }: Props) =>
      createElement(
        tag,
        Object.fromEntries(
          Object.entries(rest).filter(([key]) => !NON_DOM_PROPS.has(key)),
        ),
        children as never,
      );
  return {
    ...(await vi.importActual<object>(
      "@igrp/igrp-framework-react-design-system",
    )),
    cn: (...classes: unknown[]) => classes.filter(Boolean).join(" "),
    useIGRPToast: () => ({ igrpToast: mocks.igrpToast }),
    IGRPIcon: () => null,
    Badge: box("span"),
    Button: box("button"),
    IGRPButton: box("button"),
  };
});

vi.mock("@/features/menus/components/menu-form-dialog", () => ({
  MenuFormDialog: () => null,
}));

const mocks = vi.hoisted(() => ({
  igrpToast: vi.fn(),
  mutateAsync: vi.fn(),
  menus: [] as never[],
  error: null as Error | null,
  refetch: vi.fn(),
  dndProps: undefined as Record<string, unknown> | undefined,
}));
vi.mock("@dnd-kit/core", async () => {
  const actual =
    await vi.importActual<typeof import("@dnd-kit/core")>("@dnd-kit/core");
  const { createElement } = await import("react");
  return {
    ...actual,
    DndContext: (props: Record<string, unknown>) => {
      mocks.dndProps = props;
      return createElement(actual.DndContext, props);
    },
  };
});
vi.mock("@/features/applications/use-applications", () => ({
  useMenus: () => ({
    data: mocks.menus,
    isLoading: false,
    error: mocks.error,
    refetch: mocks.refetch,
  }),
  useUpdateMenu: () => ({ mutateAsync: mocks.mutateAsync }),
  useCreateMenu: () => ({ mutateAsync: vi.fn() }),
  useDeleteMenu: () => ({ mutateAsync: vi.fn() }),
}));

import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { MenuList } from "@/features/menus/components/menu-list";

import { renderWithIntl } from "../../helpers/intl";

const page = (code: string, name: string, position: number) => ({
  code,
  name,
  type: "MENU_PAGE",
  status: "ACTIVE",
  url: `/${code}`,
  position,
});
mocks.menus = [
  page("A", "Alfa", 0),
  page("B", "Beta", 1),
  page("C", "Gama", 2),
] as never[];

const internalApp = { code: "APP", type: "INTERNAL" } as ApplicationDTO;

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  mocks.error = null;
});

describe("MenuList move up / down", () => {
  it("swaps the first menu with the second and shows the reorder toast", async () => {
    mocks.mutateAsync.mockResolvedValue({ success: true });
    renderWithIntl(<MenuList app={internalApp} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Ações para Alfa" }),
    );
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Mover para baixo" }),
    );
    await waitFor(() => expect(mocks.mutateAsync).toHaveBeenCalledTimes(2));
    const sent = mocks.mutateAsync.mock.calls.map(([arg]) => [
      arg.menuCode,
      arg.data.position,
      arg.data.parentCode,
    ]);
    expect(sent).toEqual([
      ["B", 0, null],
      ["A", 1, null],
    ]);
    await waitFor(() =>
      expect(mocks.igrpToast).toHaveBeenCalledWith(
        expect.objectContaining({ id: "menus.reorder", type: "success" }),
      ),
    );
  });

  it("offers no move action on a system application", () => {
    renderWithIntl(
      <MenuList
        app={{ code: "APP", type: "SYSTEM" } as unknown as ApplicationDTO}
      />,
    );
    // Only «Ver» is left, so the DS shows a direct button instead of a menu.
    expect(screen.getAllByRole("button", { name: /Ver/ })).toHaveLength(3);
    expect(screen.queryByText(/Mover para/)).toBeNull();
  });
});

describe("MenuList accessibility", () => {
  it("announces the new position after a move", async () => {
    mocks.mutateAsync.mockResolvedValue({ success: true });
    renderWithIntl(<MenuList app={internalApp} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Ações para Alfa" }),
    );
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Mover para baixo" }),
    );
    const status = await screen.findByText(
      "«Alfa» movido para a posição 2 de 3.",
    );
    expect(status).toHaveAttribute("role", "status");
  });

  it("labels the list and gives dnd-kit Portuguese announcements", () => {
    renderWithIntl(<MenuList app={internalApp} />);
    expect(screen.getByLabelText("Menus, por ordem")).toBeInTheDocument();
    const a11y = mocks.dndProps?.accessibility as {
      screenReaderInstructions: { draggable: string };
      announcements: { onDragStart: (e: unknown) => string };
    };
    expect(a11y.screenReaderInstructions.draggable).toBe(
      "Para reordenar, prima espaço na pega, use as setas e prima espaço para largar. Esc cancela.",
    );
    expect(a11y.announcements.onDragStart({ active: { id: "A" } })).toContain(
      "Alfa",
    );
  });

  it("offers retry on a load error and hides the technical message", async () => {
    mocks.error = new Error("ECONNREFUSED 10.0.0.1");
    renderWithIntl(<MenuList app={internalApp} />);
    expect(screen.queryByText(/ECONNREFUSED/)).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Tentar novamente" }),
    );
    expect(mocks.refetch).toHaveBeenCalled();
  });
});
