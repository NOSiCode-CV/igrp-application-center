import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const pathname = vi.hoisted(() => ({ value: "/settings/accounts/clients" }));
vi.mock("next/navigation", () => ({
  usePathname: () => pathname.value,
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
}));
vi.mock("@igrp/framework-next", () => ({ igrpAuthorize: async () => true }));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

import AccountsLayout from "@/app/(igrp)/(home)/settings/accounts/layout";

import { renderWithIntl } from "../helpers/intl";

/** Stands in for a sub-route page that brings its own h1 and back link. */
const subPage = <h1>Página</h1>;

describe("accounts layout", () => {
  it.each(["/settings/accounts/clients", "/settings/accounts/services"])(
    "shows the section header and tabs on %s",
    async (path) => {
      pathname.value = path;
      renderWithIntl(await AccountsLayout({ children: <p>lista</p> }));
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(
        screen.getByRole("heading", { name: "title" }),
      ).toBeInTheDocument();
      expect(screen.getByRole("navigation")).toBeInTheDocument();
      expect(screen.getByText("lista")).toBeInTheDocument();
    },
  );

  it.each([
    ["/settings/accounts/clients", "description"],
    ["/settings/accounts/services", "servicesDescription"],
  ])("describes what the tab on %s lists", async (path, description) => {
    pathname.value = path;
    renderWithIntl(await AccountsLayout({ children: <p>lista</p> }));
    expect(screen.getByText(description)).toBeInTheDocument();
  });

  it.each([
    "/settings/accounts/clients/new",
    "/settings/accounts/clients/abc",
    "/settings/accounts/services/new",
    "/settings/accounts/services/abc",
  ])("leaves %s with only its own h1 and no tabs", async (path) => {
    pathname.value = path;
    renderWithIntl(await AccountsLayout({ children: subPage }));
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "Página" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
