import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { UserProfileTabs } from "@/features/users/components/user-profile-tabs";

import { renderWithIntl } from "../../helpers/intl";

vi.mock("@/features/departments/components/dept-list-simple-container", () => ({
  DepartmentListSimple: () => <div />,
}));
vi.mock("@/features/users/components/user-applications", () => ({
  default: () => <div />,
}));
vi.mock("@/features/profile/components/profile-role-list", () => ({
  default: () => <div />,
}));
vi.mock("@/features/users/components/user-signature", () => ({
  default: () => <div />,
}));

describe("UserProfileTabs", () => {
  it("tabs change at once and keep the URL", async () => {
    renderWithIntl(<UserProfileTabs user={{ id: "u1" } as never} />);
    const nav = screen.getByRole("navigation", { name: "Secções do perfil" });
    const signature = nav.querySelector('a[href="?tab=signature"]');
    expect(signature).not.toBeNull();
    // The URL has not changed (frozen search params), yet the tab is selected.
    await userEvent.click(signature as HTMLElement);
    expect(signature).toHaveAttribute("data-selected");
    expect(nav.querySelector('a[href="?tab=departments"]')).not.toHaveAttribute(
      "data-selected",
    );
  });
});
