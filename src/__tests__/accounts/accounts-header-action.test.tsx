import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const pathname = vi.hoisted(() => ({ value: "/settings/accounts/clients" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.value }));

import { AccountsHeaderAction } from "@/features/accounts/components/accounts-header-action";

import { renderWithIntl } from "../helpers/intl";

describe("AccountsHeaderAction", () => {
  it("puts the create action in the header, per tab", () => {
    pathname.value = "/settings/accounts/clients";
    const { unmount } = renderWithIntl(<AccountsHeaderAction canCreate />);
    expect(
      screen.getByRole("link", { name: "Registar cliente" }),
    ).toHaveAttribute("href", "/settings/accounts/clients/new");
    unmount();

    pathname.value = "/settings/accounts/services";
    renderWithIntl(<AccountsHeaderAction canCreate />);
    expect(
      screen.getByRole("link", { name: "Criar conta de serviço" }),
    ).toHaveAttribute("href", "/settings/accounts/services/new");
  });

  it("renders nothing on a detail route or without permission", () => {
    pathname.value = "/settings/accounts/clients/abc";
    const { container, unmount } = renderWithIntl(
      <AccountsHeaderAction canCreate />,
    );
    expect(container).toBeEmptyDOMElement();
    unmount();

    pathname.value = "/settings/accounts/clients";
    const r = renderWithIntl(<AccountsHeaderAction canCreate={false} />);
    expect(r.container).toBeEmptyDOMElement();
  });
});
