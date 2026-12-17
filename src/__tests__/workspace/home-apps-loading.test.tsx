import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// While the first request is in flight there is no data yet: the lists must
// say "loading", not "you have no applications".
const pending = {
  data: undefined,
  isPending: true,
  isError: false,
  error: null,
  refetch: vi.fn(),
};

vi.mock("@/features/users/use-users", () => ({
  useCurrentUserApplications: () => pending,
  useGetCurrentUserRecentApplications: () => pending,
  useCurrentUserFavoriteApplications: () => ({ data: undefined }),
  useAddCurrentUserFavoriteApplication: () => ({ mutate: vi.fn() }),
  useRemoveCurrentUserFavoriteApplication: () => ({ mutate: vi.fn() }),
}));

import { AppCatalog } from "@/features/workspace/components/home-apps/app-catalog";
import { RecentlyAccessed } from "@/features/workspace/components/home-apps/recently-accessed";

import { renderWithIntl } from "../helpers/intl";

describe("home app lists while pending", () => {
  // IGRPLoadingState appears after a 300 ms delay, so wait for it.
  it("AppCatalog shows a loading status, not the empty state", async () => {
    renderWithIntl(<AppCatalog />);
    await waitFor(() =>
      expect(
        screen
          .getAllByRole("status")
          .some((el) => el.textContent?.includes("A carregar aplicações…")),
      ).toBe(true),
    );
    expect(screen.queryByText(/ainda não tem aplicações/i)).toBeNull();
    expect(screen.queryByText(/nenhuma aplicação/i)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("RecentlyAccessed shows a loading status, not the empty state", async () => {
    renderWithIntl(<RecentlyAccessed />);
    await waitFor(() =>
      expect(
        screen
          .getAllByRole("status")
          .some((el) =>
            el.textContent?.includes("A carregar aplicações recentes…"),
          ),
      ).toBe(true),
    );
    expect(
      screen.queryByText(/as aplicações que abrir aparecem aqui/i),
    ).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
