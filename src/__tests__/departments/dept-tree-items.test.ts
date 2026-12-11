import type { DepartmentDTO } from "@igrp/platform-access-management-client-ts";
import { describe, expect, it, vi } from "vitest";

import {
  collectIds,
  countDepartments,
  type DeptTreeActions,
  toTreeViewItems,
} from "@/features/departments/dept-tree-items";
import { buildTree } from "@/features/departments/dept-tree-utils";

const dept = (
  code: string,
  extra: Partial<DepartmentDTO> = {},
): DepartmentDTO =>
  ({
    code,
    name: `Name ${code}`,
    status: "ACTIVE",
    parentCode: null,
    ...extra,
  }) as DepartmentDTO;

const messages: Record<string, string> = {
  "actions.edit": "Editar",
  "tree.createSub": "Criar subdepartamento",
  "tree.delete": "Eliminar",
  "tree.inactive": "Inativo",
};
const t = (key: string) => messages[key] ?? key;

const actions = (): DeptTreeActions => ({
  onEdit: vi.fn(),
  onCreateSub: vi.fn(),
  onDelete: vi.fn(),
});

describe("toTreeViewItems", () => {
  it("maps code, name and children", () => {
    const tree = buildTree([
      dept("A"),
      dept("B", { name: "" }),
      dept("A1", { parentCode: "A" }),
    ]);
    const items = toTreeViewItems(tree, actions(), t);
    expect(items.map((i) => [i.id, i.label])).toEqual([
      ["A", "Name A"],
      ["B", "B"],
    ]);
    expect(items[0].children?.map((i) => i.id)).toEqual(["A1"]);
  });

  it("gives each row edit, add subdepartment and delete", () => {
    const a = actions();
    const [item] = toTreeViewItems(buildTree([dept("A")]), a, t);
    expect(item.actions?.map((x) => x.id)).toEqual([
      "edit",
      "createSub",
      "delete",
    ]);
    const del = item.actions?.[2];
    expect(del?.tone).toBe("destructive");
    expect(del?.label.endsWith("…")).toBe(true);
    del?.onSelect?.();
    expect(a.onDelete).toHaveBeenCalledWith(
      expect.objectContaining({ code: "A" }),
    );
  });

  it("shows an inactive department in its name", () => {
    const [item] = toTreeViewItems(
      buildTree([dept("A", { status: "INACTIVE" } as never)]),
      actions(),
      t,
    );
    expect(JSON.stringify(item.endContent)).toContain("Inativo");
  });
});

describe("countDepartments", () => {
  it("counts top-level and total separately", () => {
    const list = [
      ...["A", "B", "C", "D", "E", "F"].map((c) => dept(c)),
      dept("A1", { parentCode: "A" }),
    ];
    expect(countDepartments(list)).toEqual({ top: 6, total: 7 });
    expect(countDepartments([dept("X", { parentCode: "MISSING" })])).toEqual({
      top: 1,
      total: 1,
    });
  });
});

describe("collectIds", () => {
  it("returns every code in the tree", () => {
    const tree = buildTree([dept("A"), dept("A1", { parentCode: "A" })]);
    expect(collectIds(tree)).toEqual(["A", "A1"]);
  });
});
