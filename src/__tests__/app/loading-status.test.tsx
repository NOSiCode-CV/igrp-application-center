import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomeLoading from "@/app/(igrp)/(home)/loading";
import { AppListSkeleton } from "@/features/applications/components/app-list-skeleton";
import { UserDetailSkeleton } from "@/features/users/components/user-detail-skeleton";

import { renderWithIntl } from "../helpers/intl";

// R14: a loading state announces itself, not only a grey shape.
describe("loading skeletons are announced", () => {
  it.each([
    ["Início", HomeLoading, "A carregar o início…"],
    ["Aplicações", AppListSkeleton, "A carregar aplicações…"],
    ["Utilizador", UserDetailSkeleton, "A carregar utilizador…"],
  ])("%s", (_, Skeleton, label) => {
    renderWithIntl(<Skeleton />);
    expect(screen.getByRole("status")).toHaveTextContent(label);
  });
});
