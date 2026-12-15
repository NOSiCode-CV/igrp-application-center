import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
      screen.getByRole("link", { name: "Contas de serviço" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("marks the services link current on a services route", () => {
    pathname.value = "/settings/accounts/services/abc";
    renderWithIntl(<AccountsTabs />);
    expect(
      screen.getByRole("link", { name: "Contas de serviço" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: "Clientes OAuth" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("links to the two account routes", () => {
    pathname.value = "/settings/accounts/clients";
    renderWithIntl(<AccountsTabs />);
    expect(
      screen.getByRole("link", { name: "Clientes OAuth" }),
    ).toHaveAttribute("href", "/settings/accounts/clients");
    expect(
      screen.getByRole("link", { name: "Contas de serviço" }),
    ).toHaveAttribute("href", "/settings/accounts/services");
  });

  it("shows no stale pending state after a click and Back", async () => {
    pathname.value = "/settings/accounts/clients";
    const { rerender } = renderWithIntl(
      <AccountsTabs>
        <p>conteudo</p>
      </AccountsTabs>,
    );
    await userEvent.click(
      screen.getByRole("link", { name: "Contas de serviço" }),
    );
    pathname.value = "/settings/accounts/services";
    rerender(
      <AccountsTabs>
        <p>conteudo</p>
      </AccountsTabs>,
    );
    pathname.value = "/settings/accounts/clients";
    rerender(
      <AccountsTabs>
        <p>conteudo</p>
      </AccountsTabs>,
    );
    expect(
      screen.getByRole("link", { name: "Clientes OAuth" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: "Contas de serviço" }),
    ).not.toHaveAttribute("aria-current");
    expect(screen.queryByText(/a carregar/i)).not.toBeInTheDocument();
  });

  it("keeps focus on the activated link when the route arrives (I4)", async () => {
    pathname.value = "/settings/accounts/clients";
    const { rerender } = renderWithIntl(<AccountsTabs />);
    const services = screen.getByRole("link", { name: "Contas de serviço" });
    services.focus();
    await userEvent.keyboard("{Enter}");
    pathname.value = "/settings/accounts/services";
    rerender(<AccountsTabs />);
    expect(
      screen.getByRole("link", { name: "Contas de serviço" }),
    ).toHaveFocus();
  });

  it("is a named navigation landmark, not a tablist", () => {
    pathname.value = "/settings/accounts/clients";
    renderWithIntl(<AccountsTabs />);
    expect(
      screen.getByRole("navigation", {
        name: "Secções de clientes OAuth e contas de serviço",
      }),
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
