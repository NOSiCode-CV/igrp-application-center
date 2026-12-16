import { render, screen } from "@testing-library/react";
import { createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import { accessColumns } from "@/features/audit/components/access-report-columns";
import pt from "@/i18n/messages/pt.json";

const t = createTranslator({ locale: "pt", messages: pt, namespace: "audit" });

function cell(accessorKey: string, original: Record<string, string>) {
  const col = accessColumns(t, undefined, vi.fn()).find(
    (c) => "accessorKey" in c && c.accessorKey === accessorKey,
  );
  // biome-ignore lint/suspicious/noExplicitAny: a minimal row for a cell renderer.
  const render_ = (col as any).cell as (ctx: unknown) => React.ReactNode;
  return render(<div>{render_({ row: { original } })}</div>);
}

describe("access report columns", () => {
  it("shows a known action in Portuguese", () => {
    cell("action", { action: "TOKEN_ISSUED" });
    expect(screen.getByText("Token emitido")).toBeInTheDocument();
  });

  it("unknown actions show raw in mono", () => {
    cell("action", { action: "FOO_BAR" });
    expect(screen.getByText("FOO_BAR")).toHaveClass("font-mono");
  });

  it("anonymous user reads Anónimo", () => {
    cell("username", { username: "anonymousUser" });
    expect(screen.getByText("Anónimo")).toBeInTheDocument();
  });

  it("module column hides without data", () => {
    const keys = (showModule: boolean) =>
      accessColumns(t, undefined, vi.fn(), showModule).map(
        (c) => "accessorKey" in c && c.accessorKey,
      );
    expect(keys(false)).not.toContain("module");
    expect(keys(true)).toContain("module");
  });

  // Board T18: Data, Ação, Utilizador, Entidade, Resultado; roles and IP last.
  it("follows the board's column order", () => {
    expect(
      accessColumns(t, undefined, vi.fn(), true).map(
        (c) => "accessorKey" in c && c.accessorKey,
      ),
    ).toEqual([
      "timestamp",
      "action",
      "username",
      "module",
      "status",
      "role",
      "ipAddress",
    ]);
  });
});
