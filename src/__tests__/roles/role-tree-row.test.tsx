import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RoleTreeRow } from "@/features/roles/components/role.tree-row";
import { RoleTreeContext } from "@/features/roles/components/role-tree-context";

import { renderWithIntl } from "../helpers/intl";

afterEach(cleanup);

describe("RoleTreeRow", () => {
  it("names the row menu after the code when the role has no name", () => {
    const noop = vi.fn();
    renderWithIntl(
      <RoleTreeContext
        value={{
          expandedRoles: new Set(),
          toggleExpand: noop,
          handleEdit: noop,
          handleNewSubRole: noop,
          handlePermissions: noop,
          handleDelete: noop,
        }}
      >
        <table>
          <tbody>
            <RoleTreeRow
              role={{ code: "ADM", name: "", status: "ACTIVE" } as never}
            />
          </tbody>
        </table>
      </RoleTreeContext>,
      { locale: "pt" },
    );
    expect(
      screen.getByRole("button", { name: "Ações para ADM" }),
    ).toBeInTheDocument();
  });
});
