import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DeptTreeContext } from "@/features/departments/components/dept-tree-context";
import DepartmentTreeItem from "@/features/departments/components/dept-tree-item";

import { renderWithIntl } from "../../helpers/intl";

afterEach(cleanup);

describe("DepartmentTreeItem", () => {
  it("names the row menu after the code when the department has no name", () => {
    const noop = vi.fn();
    renderWithIntl(
      <DeptTreeContext
        value={{
          selectedCode: null,
          expanded: new Set(),
          searchActive: false,
          select: noop,
          toggle: noop,
          onEdit: noop,
          onCreateSub: noop,
          onDelete: noop,
        }}
      >
        <DepartmentTreeItem
          dept={{ code: "FIN", name: "", status: "ACTIVE" } as never}
        />
      </DeptTreeContext>,
      { locale: "pt" },
    );
    expect(
      screen.getByRole("button", { name: "Ações para FIN" }),
    ).toBeInTheDocument();
  });
});
