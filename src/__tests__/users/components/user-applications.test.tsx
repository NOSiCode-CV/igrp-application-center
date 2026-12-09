import type { ApplicationDTO } from "@igrp/platform-access-management-client-ts";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithIntl as render } from "../../helpers/intl";

const APPS = [
  { id: "1", code: "ALPHA", name: "Alpha" },
  { id: "2", code: "BETA", name: "Beta" },
] as unknown as ApplicationDTO[];

const query = { data: APPS, isLoading: false };

vi.mock("@/features/users/use-users", () => ({
  useCurrentUserApplications: () => query,
  useUserApplications: () => query,
}));
vi.mock("@/features/applications/components/app-card", () => ({
  ApplicationCard: ({ app }: { app: ApplicationDTO }) => <p>{app.name}</p>,
}));

import UserApplications from "@/features/users/components/user-applications";

beforeEach(() => {
  query.data = APPS;
  query.isLoading = false;
});

describe("UserApplications search", () => {
  it("shows every item again when the search is cleared", async () => {
    render(<UserApplications />);
    const search = screen.getByRole("searchbox", {
      name: /pesquisar aplicação/i,
    });

    await userEvent.type(search, "alp");
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.queryByText("Beta")).not.toBeInTheDocument();

    await userEvent.clear(search);
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.getByText("Beta")).toBeInTheDocument();
  });

  it("disables the search while the applications load", () => {
    query.isLoading = true;
    render(<UserApplications />);
    expect(
      screen.getByRole("searchbox", { name: /pesquisar aplicação/i }),
    ).toBeDisabled();
  });
});
