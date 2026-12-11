import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithIntl as render } from "../helpers/intl";

vi.mock("@/features/workspace/components/home-apps/app-catalog", () => ({
  AppCatalog: () => null,
}));
vi.mock("@/features/workspace/components/home-apps/recently-accessed", () => ({
  RecentlyAccessed: () => null,
}));
vi.mock("@/features/workspace/components/home-apps/welcome-banner", () => ({
  WelcomeBanner: () => null,
}));

import { HomeAppsTab } from "@/features/workspace/components/home-apps/home-apps-tab";

describe("HomeAppsTab header", () => {
  it("shows the page title and its subtitle", () => {
    render(<HomeAppsTab />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Início",
    );
    expect(
      screen.getByText("As aplicações a que tem acesso."),
    ).toBeInTheDocument();
  });
});
