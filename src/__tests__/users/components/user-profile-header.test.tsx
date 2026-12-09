import type { IGRPUserDTO } from "@igrp/platform-access-management-client-ts";
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { UserProfileHeader } from "@/features/users/components/user-profile-header";
import pt from "@/i18n/messages/pt.json";

import { renderWithIntl } from "../../helpers/intl";

vi.mock("@/features/users/components/user-profile-avatar", () => ({
  UserProfileAvatar: () => null,
}));
vi.mock("@/features/users/components/user-profile-editable-name", () => ({
  UserProfileEditableName: () => <span>name</span>,
}));

const renderHeader = (status: string) =>
  renderWithIntl(
    <UserProfileHeader
      user={{ id: 1, email: "a@b.c", status } as unknown as IGRPUserDTO}
      avatarUrl={null}
      isResolvingAvatar={false}
      isUploadingAvatar={false}
      onUploadAvatar={vi.fn()}
      onSaveName={vi.fn()}
    />,
  );

describe("UserProfileHeader status badge", () => {
  it("shows the temporary label for a TEMPORARY user", () => {
    renderHeader("TEMPORARY");
    expect(screen.getByText(pt.common.status.temporary)).toBeInTheDocument();
    expect(screen.queryByText(pt.common.status.inactive)).toBeNull();
  });

  it("shows the active label for an ACTIVE user", () => {
    renderHeader("ACTIVE");
    expect(screen.getByText(pt.common.status.active)).toBeInTheDocument();
  });
});
