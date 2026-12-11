import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ReportQuery } from "@/features/audit/lib/report-query";

const setQuery = vi.fn();
const QUERY: ReportQuery = {
  tab: "access",
  range: { preset: "30d" },
  page: 3,
  size: 20,
  filters: { status: "SUCCESS" },
};
const STATE = [QUERY, setQuery] as const;

vi.mock("@/features/audit/use-audit", () => ({ useReportQuery: () => STATE }));
vi.mock("@/features/audit/components/access-report-tab", () => ({
  AccessReportTab: () => <p>access tab</p>,
}));
vi.mock("@/features/audit/components/settings-report-tab", () => ({
  SettingsReportTab: () => <p>settings tab</p>,
}));
vi.mock("@/features/audit/components/report-date-range", () => ({
  ReportDateRange: () => null,
}));
vi.mock("@igrp/igrp-framework-react-design-system", async () => {
  return {
    ...(await vi.importActual<object>(
      "@igrp/igrp-framework-react-design-system",
    )),
    IGRPIcon: () => null,
    IGRPPageHeader: ({
      title,
      description,
    }: {
      title: string;
      description: string;
    }) => (
      <header>
        <h1>{title}</h1>
        <p>{description}</p>
      </header>
    ),
  };
});

import { AuditScreen } from "@/features/audit/components/audit-screen";

beforeEach(() => vi.clearAllMocks());

describe("AuditScreen", () => {
  it("renders only the active tab", () => {
    render(<AuditScreen />);
    expect(
      screen.getByRole("heading", { name: "Auditoria" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Entradas, tokens e acessos negados na plataforma."),
    ).toBeInTheDocument();
    expect(screen.getByText("access tab")).toBeInTheDocument();
    expect(screen.queryByText("settings tab")).not.toBeInTheDocument();
  });

  it("reports use IGRPTabs", () => {
    render(<AuditScreen />);
    // Horizon tabs: the radix tablist with the two reports, no tile markup.
    expect(screen.getByRole("tablist")).toBeVisible();
    expect(screen.getByRole("tab", { name: "Acessos" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("switching tab keeps the range and clears filters and page", async () => {
    render(<AuditScreen />);
    await userEvent.click(screen.getByRole("tab", { name: "Definições" }));
    expect(setQuery).toHaveBeenCalledWith({
      ...QUERY,
      tab: "settings",
      page: 0,
      filters: {},
    });
  });
});
