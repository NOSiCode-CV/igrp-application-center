// Menu tree rows: child count on groups/folders, page route (a bare "#" is no
// route), and the rail elbow that ties each child to its parent.

import type { IGRPMenuItemArgs } from "@igrp/framework-next-types";
import type { ApplicationDTO } from "@igrp/platform-access-management-client-ts";
import { afterEach, describe, expect, it, vi } from "vitest";

// The real design system pulls the whole lucide icon set through vitest's
// transform and exhausts the worker heap; plain elements stand in for it.
vi.mock("@igrp/igrp-framework-react-design-system", async () => {
  const { createElement } = await import("react");
  type Props = Record<string, unknown> & { children?: unknown };
  const NON_DOM_PROPS = new Set(["asChild", "variant", "size", "align"]);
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
    IGRPIcon: () => null,
    Badge: box("span"),
    Button: box("button"),
  };
});

import { DndContext } from "@dnd-kit/core";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { SortableMenuItem } from "@/features/menus/components/menu-sortable-item";
import { MenuTreeContext } from "@/features/menus/components/menu-tree-context";

import { renderWithIntl } from "../../helpers/intl";

const MENUS = [
  { code: "FOLDER", name: "Pasta Menu", type: "FOLDER", position: 0 },
  {
    code: "P1",
    name: "Menu 1",
    type: "MENU_PAGE",
    parentCode: "FOLDER",
    url: "#",
    position: 0,
  },
  {
    code: "P2",
    name: "Menu 2",
    type: "MENU_PAGE",
    parentCode: "FOLDER",
    pageSlug: "/reports",
    position: 1,
  },
] as IGRPMenuItemArgs[];

function renderTree(
  locale: "en" | "pt" = "en",
  onEdit = () => {},
  moves: { onMoveUp?: () => void; onMoveDown?: () => void } = {},
  menu: IGRPMenuItemArgs = MENUS[0],
  appType = "INTERNAL",
) {
  const noop = () => {};
  return renderWithIntl(
    <DndContext>
      <MenuTreeContext
        value={{
          app: { code: "APP", type: appType } as ApplicationDTO,
          allMenus: MENUS,
          onView: noop,
          onEdit,
          onAddInternalPage: noop,
          onAddExternalPage: noop,
          ...moves,
        }}
      >
        <SortableMenuItem menu={menu} />
      </MenuTreeContext>
    </DndContext>,
    { locale },
  );
}

afterEach(cleanup);

describe("SortableMenuItem", () => {
  it("shows how many menus a folder holds", () => {
    renderTree();
    expect(screen.getByText("2 items")).toBeInTheDocument();
  });

  it("pluralises the count from the catalog", () => {
    renderTree("pt");
    expect(screen.getByText("2 itens")).toBeInTheDocument();
  });

  it("shows the page route and treats a bare # as no URL", () => {
    renderTree();
    expect(screen.getByText("/reports")).toBeInTheDocument();
    expect(screen.getByText("No URL")).toBeInTheDocument();
    expect(screen.queryByText("#")).not.toBeInTheDocument();
  });

  it("ends the rail at the last child (└) and runs it past the others (├)", () => {
    renderTree();
    const rails = (name: string) => {
      const row = screen.getByText(name).closest(".group");
      return Array.from(row?.querySelectorAll("span[aria-hidden]") ?? []).map(
        (el) => el.className,
      );
    };
    expect(rails("Menu 1").some((c) => c.includes("h-full"))).toBe(true);
    expect(rails("Menu 2").some((c) => c.includes("h-1/2"))).toBe(true);
  });

  it("opens and runs a row action with the keyboard", async () => {
    const onEdit = vi.fn();
    renderTree("pt", onEdit);
    const trigger = screen.getByRole("button", {
      name: "Ações para Pasta Menu",
    });
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Editar menu" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onEdit).toHaveBeenCalledWith(MENUS[0]);
  });

  it("closes the menu with Escape and returns focus to the trigger", async () => {
    renderTree("pt");
    const trigger = screen.getByRole("button", {
      name: "Ações para Pasta Menu",
    });
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  async function openActions(name: string) {
    await userEvent.click(
      screen.getByRole("button", { name: `Ações para ${name}` }),
    );
  }
  const MOVES = { onMoveUp: vi.fn(), onMoveDown: vi.fn() };

  it("names the drag handle after the menu, without dimming the icon", () => {
    renderTree("pt", undefined, MOVES, MENUS[1]);
    const handle = screen.getByRole("button", { name: "Reordenar Menu 1" });
    expect(handle.className).not.toMatch(/opacity|\/50/);
  });

  it("lists the row actions in the ⋯ menu", async () => {
    renderTree("pt", undefined, MOVES, MENUS[0]);
    await openActions("Pasta Menu");
    for (const name of ["Editar menu", "Mover para baixo", "Eliminar menu"]) {
      expect(screen.getByRole("menuitem", { name })).toBeInTheDocument();
    }
  });

  it("disables «Mover para cima» on the first menu of a level", async () => {
    renderTree("pt", undefined, MOVES, MENUS[1]);
    await openActions("Menu 1");
    expect(
      screen.getByRole("menuitem", { name: /Mover para cima/ }),
    ).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Mover para baixo" }),
    );
    expect(MOVES.onMoveDown).toHaveBeenCalledWith(MENUS[1]);
  });

  it("disables «Mover para baixo» on the last menu of a level", async () => {
    renderTree("pt", undefined, MOVES, MENUS[2]);
    await openActions("Menu 2");
    expect(
      screen.getByRole("menuitem", { name: /Mover para baixo/ }),
    ).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Mover para cima" }),
    );
    expect(MOVES.onMoveUp).toHaveBeenCalledWith(MENUS[2]);
  });

  it("offers no move action when the list passes no handlers", async () => {
    renderTree("pt", undefined, {}, MENUS[2]);
    await openActions("Menu 2");
    expect(screen.queryByRole("menuitem", { name: /Mover para/ })).toBeNull();
  });
});
