import { render, screen } from "@testing-library/react";
import { createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import { accessColumns } from "@/features/audit/components/access-report-columns";
import { settingsColumns } from "@/features/audit/components/settings-report-columns";
import pt from "@/i18n/messages/pt.json";

const t = createTranslator({ locale: "pt", messages: pt, namespace: "audit" });

function statusCell(columns: readonly object[], status: string) {
  const col = columns.find(
    (c) => "accessorKey" in c && c.accessorKey === "status",
  );
  const cell = (col as { cell?: unknown } | undefined)?.cell as (
    ctx: unknown,
  ) => React.ReactElement;
  return cell({ row: { original: { status } } });
}

describe.each([
  ["access", () => accessColumns(t, undefined, vi.fn())],
  ["settings", () => settingsColumns(t, undefined, vi.fn())],
])("%s report status cell", (_name, build) => {
  it("shows the catalog text of a known status", () => {
    render(statusCell(build(), "ACCESS_DENIED"));
    expect(screen.getByText("Acesso negado")).toBeInTheDocument();
  });

  it("shows the raw value of an unknown status", () => {
    render(statusCell(build(), "FOO"));
    expect(screen.getByText("FOO")).toBeInTheDocument();
  });
});
