import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/applications/use-applications", () => ({
  useApplications: () => ({
    data: [{ code: "ALPHA", name: "Alpha", status: "ACTIVE" }],
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  }),
}));
vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  Tooltip: () => null,
  TooltipContent: () => null,
  TooltipTrigger: () => null,
}));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("@/features/applications/components/application-form-dialog", () => ({
  ApplicationFormDialog: () => null,
}));

import { screen } from "@testing-library/react";

import { ApplicationList } from "@/features/applications/components/app-list";

import { renderWithIntl } from "../helpers/intl";

describe("ApplicationList header", () => {
  it("shows the board title, description and the new-application action", () => {
    renderWithIntl(<ApplicationList />);
    expect(
      screen.getByRole("heading", { name: "Aplicações" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Registe as aplicações e organize os seus menus."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Nova aplicação" }),
    ).toBeInTheDocument();
  });
});
