import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ReportEmptyState } from "@/features/audit/components/report-empty-state";

describe("ReportEmptyState", () => {
  it("offers to clear filters when filters are active", async () => {
    const onClear = vi.fn();
    render(<ReportEmptyState filtered onClearFilters={onClear} />);
    expect(
      screen.getByText("Nenhum evento corresponde aos filtros"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "O utilizador e a entidade têm de coincidir exatamente. Limpe os filtros para ver todos os eventos do período.",
      ),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Limpar filtros" }),
    );
    expect(onClear).toHaveBeenCalledOnce();
    expect(screen.getByRole("status")).toHaveAttribute(
      "data-kind",
      "no-results",
    );
  });

  it("suggests widening the period when nothing is filtered", () => {
    render(<ReportEmptyState filtered={false} onClearFilters={vi.fn()} />);
    expect(screen.getByText("Sem eventos neste período")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveAttribute("data-kind", "no-data");
  });
});
