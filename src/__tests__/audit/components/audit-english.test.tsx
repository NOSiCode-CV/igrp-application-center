import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { ReportQuery } from "@/features/audit/lib/report-query";

import { renderWithIntl } from "../../helpers/intl";

const QUERY: ReportQuery = {
  tab: "access",
  range: { preset: "7d" },
  page: 0,
  size: 20,
  filters: {},
};
// One state object for every render: a new one per call would re-render forever.
const STATE = [QUERY, vi.fn()] as const;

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
vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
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
  IGRPCombobox: ({ label }: { label: string }) => <span>{label}</span>,
}));

import { AuditScreen } from "@/features/audit/components/audit-screen";
import { ReportEmptyState } from "@/features/audit/components/report-empty-state";
import { useReportPagination } from "@/features/audit/components/report-pager";
import { SettingsChangeDetail } from "@/features/audit/components/settings-change-detail";

function Noun() {
  const { itemNoun } = useReportPagination(
    { page: 0, size: 20 } as never,
    { totalElements: 45, totalPages: 3 },
    false,
    () => {},
  );
  return <span>{`${itemNoun.one}/${itemNoun.other}`}</span>;
}

describe("audit in English", () => {
  it("renders the page header and the two report tabs", () => {
    renderWithIntl(<AuditScreen />, { locale: "en" });
    expect(screen.getByRole("heading", { name: "Audit" })).toBeInTheDocument();
    expect(
      screen.getByText("Sign-ins, tokens and denied access on the platform."),
    ).toBeInTheDocument();
    expect(screen.getByRole("tablist")).toBeVisible();
    expect(screen.getByRole("tab", { name: "Settings" })).toBeVisible();
  });

  // The DS pager writes the range; the app gives it the noun per language.
  it("names the report items in French and English", () => {
    const fr = renderWithIntl(<Noun />, { locale: "fr" });
    expect(screen.getByText("événement/événements")).toBeVisible();
    fr.unmount();
    renderWithIntl(<Noun />, { locale: "en" });
    expect(screen.getByText("event/events")).toBeVisible();
  });

  it("renders the empty state in English", () => {
    renderWithIntl(<ReportEmptyState filtered onClearFilters={vi.fn()} />, {
      locale: "en",
    });
    expect(screen.getByText("No events match the filters")).toBeVisible();
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeVisible();
  });

  it("renders the change detail in English", () => {
    renderWithIntl(
      <SettingsChangeDetail
        row={
          {
            ipAddress: "10.0.0.1",
            relatedEntity: "ADMIN",
            previousValue: "name=A",
            newValue: "name=B",
          } as never
        }
      />,
      { locale: "en" },
    );
    expect(screen.getByText("IP address:")).toBeVisible();
    expect(screen.getByText("Related entity:")).toBeVisible();
    expect(screen.getByText("Before:")).toBeInTheDocument();
  });
});
