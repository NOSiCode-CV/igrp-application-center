import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomeLoading from "@/app/(igrp)/(home)/loading";
import OAuthClientDetailLoading from "@/app/(igrp)/(home)/settings/accounts/clients/[id]/loading";
import AuditLoading from "@/app/(igrp)/(home)/settings/audit/loading";
import CustomizationLoading from "@/app/(igrp)/(home)/settings/customization/loading";
import SettingsLoading from "@/app/(igrp)/(home)/settings/loading";
import UsersLoading from "@/app/(igrp)/(home)/settings/users/loading";
import { AppListSkeleton } from "@/features/applications/components/app-list-skeleton";
import { UserDetailSkeleton } from "@/features/users/components/user-detail-skeleton";

import { renderWithIntl } from "../helpers/intl";

// R14: a loading state announces itself, not only a grey shape.
describe("loading skeletons are announced", () => {
  it.each([
    ["Início", HomeLoading, "A carregar o início…"],
    ["Aplicações", AppListSkeleton, "A carregar aplicações…"],
    ["Utilizador", UserDetailSkeleton, "A carregar utilizador…"],
    ["Definições", SettingsLoading, "A carregar as definições…"],
    ["Utilizadores", UsersLoading, "A carregar utilizadores…"],
    ["Cliente OAuth", OAuthClientDetailLoading, "A carregar o cliente OAuth…"],
    ["Auditoria", AuditLoading, "A carregar eventos…"],
    ["Personalização", CustomizationLoading, "A carregar a personalização…"],
  ])("%s", (_, Skeleton, label) => {
    renderWithIntl(<Skeleton />);
    expect(screen.getByRole("status")).toHaveTextContent(label);
  });
});
