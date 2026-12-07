import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const pathname = vi.hoisted(() => ({ value: "/settings/accounts/clients" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.value }));

import { AccountsTabs } from "@/features/accounts/components/accounts-tabs";

import { renderWithIntl } from "../helpers/intl";

describe("AccountsTabs", () => {
  it("marks the clients link current on a client route", () => {
    pathname.value = "/settings/accounts/clients/abc";
    renderWithIntl(<AccountsTabs />);
    expect(
      screen.getByRole("link", { name: "Clientes OAuth" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: "Contas de Serviço" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("marks the services link current on a services route", () => {
    pathname.value = "/settings/accounts/services/abc";
    renderWithIntl(<AccountsTabs />);
    expect(
      screen.getByRole("link", { name: "Contas de Serviço" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: "Clientes OAuth" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("is a named navigation landmark, not a tablist", () => {
    pathname.value = "/settings/accounts/clients";
    renderWithIntl(<AccountsTabs />);
    expect(
      screen.getByRole("navigation", { name: "Secções de Contas e Serviços" }),
    ).toBeVisible();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });

  it("renders its children below the links", () => {
    pathname.value = "/settings/accounts/clients";
    renderWithIntl(
      <AccountsTabs>
        <p>conteudo</p>
      </AccountsTabs>,
    );
    expect(screen.getByText("conteudo")).toBeVisible();
  });

  it("renders the links in English", () => {
    pathname.value = "/settings/accounts/clients";
    renderWithIntl(<AccountsTabs />, { locale: "en" });
    expect(screen.getByRole("link", { name: "OAuth clients" })).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Service accounts" }),
    ).toBeVisible();
  });
});
