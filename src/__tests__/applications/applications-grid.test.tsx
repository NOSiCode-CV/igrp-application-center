import type { ApplicationDTO } from "@igrp/platform-access-management-client-ts";
import { describe, expect, it, vi } from "vitest";

vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  Badge: () => null,
  Separator: () => null,
  cn: (...classes: unknown[]) => classes.filter(Boolean).join(" "),
  Button: () => null,
  IGRPButton: ({
    children,
    onClick,
  }: {
    children?: React.ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  IGRPIcon: () => null,
  Tooltip: () => null,
  TooltipContent: () => null,
  TooltipTrigger: () => null,
}));

vi.mock("next/image", () => ({ default: () => null }));

vi.mock("@/components/button-link-tooltip", () => ({
  ButtonLinkTooltip: () => null,
}));

import { cleanup, fireEvent, screen } from "@testing-library/react";

import {
  ApplicationsGrid,
  filterApplications,
} from "@/features/applications/components/applications-grid";

import { renderWithIntl } from "../helpers/intl";

const apps = [
  { code: "ALPHA", name: "Alpha", description: "first", status: "ACTIVE" },
  { code: "BETA", name: "Beta", description: "second", status: "INACTIVE" },
  { code: "GAMMA", name: "Gamma", description: undefined, status: "ACTIVE" },
] as unknown as ApplicationDTO[];

describe("filterApplications", () => {
  it("returns all when search and filter are empty", () => {
    expect(filterApplications(apps, "", [])).toHaveLength(3);
  });

  it("matches by name (case-insensitive)", () => {
    expect(filterApplications(apps, "alp", []).map((a) => a.code)).toEqual([
      "ALPHA",
    ]);
  });

  it("matches by code", () => {
    expect(filterApplications(apps, "beta", []).map((a) => a.code)).toEqual([
      "BETA",
    ]);
  });

  it("matches by description", () => {
    expect(filterApplications(apps, "second", []).map((a) => a.code)).toEqual([
      "BETA",
    ]);
  });

  it("filters by status", () => {
    expect(filterApplications(apps, "", ["ACTIVE"]).map((a) => a.code)).toEqual(
      ["ALPHA", "GAMMA"],
    );
  });

  it("combines search and status", () => {
    expect(
      filterApplications(apps, "a", ["ACTIVE"]).map((a) => a.code),
    ).toEqual(["ALPHA", "GAMMA"]);
  });
});

describe("ApplicationsGrid count", () => {
  const renderGrid = (
    locale: "pt" | "en" | "fr",
    list: ApplicationDTO[],
    statusFilter: string[] = [],
  ) =>
    renderWithIntl(
      <ApplicationsGrid
        applications={list}
        searchTerm=""
        statusFilter={statusFilter}
        onEdit={() => {}}
        emptyState={null}
      />,
      { locale },
    );

  it("agrees in number, in every language", () => {
    renderGrid("pt", apps.slice(0, 1));
    expect(screen.getByText("1 aplicação")).toBeInTheDocument();
    cleanup();
    renderGrid("en", apps);
    expect(screen.getByText("3 applications")).toBeInTheDocument();
  });

  it("says how many are shown when filtered", () => {
    renderGrid("fr", apps, ["INACTIVE"]);
    expect(
      screen.getByText("Affichage de 1 sur 3 applications"),
    ).toBeInTheDocument();
  });
});

describe("ApplicationsGrid no results", () => {
  it("shows a no-results state with a way to clear the filters", () => {
    const onClear = vi.fn();
    renderWithIntl(
      <ApplicationsGrid
        applications={apps}
        searchTerm="zzz"
        statusFilter={[]}
        onEdit={() => {}}
        emptyState={null}
        onClearFilters={onClear}
      />,
    );
    expect(screen.getByRole("status")).toHaveAttribute(
      "data-kind",
      "no-results",
    );
    fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(onClear).toHaveBeenCalledOnce();
  });
});
