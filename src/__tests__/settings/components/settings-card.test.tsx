import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  SettingsCard,
  type SettingsItem,
} from "@/features/settings/components/settings-card";

import { renderWithIntl as render } from "../../helpers/intl";

vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  IGRPIcon: () => null,
  cn: (...args: unknown[]) =>
    args
      .flat()
      .filter((a) => typeof a === "string")
      .join(" "),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

const activeItem: SettingsItem = {
  id: "gestao-de-aplicacoes",
  title: "Gestão de Aplicações",
  description: "Crie, edite e gerencie suas aplicações.",
  icon: "AppWindow",
  href: "/settings/applications",
};

describe("SettingsCard", () => {
  describe("active card", () => {
    it("renders as a link with the correct href", () => {
      render(<SettingsCard item={activeItem} />);
      const link = screen.getByRole("link", { name: /gestão de aplicações/i });
      expect(link).toHaveAttribute("href", "/settings/applications");
    });

    it("renders title and description", () => {
      render(<SettingsCard item={activeItem} />);
      expect(screen.getByText("Gestão de Aplicações")).toBeInTheDocument();
      expect(
        screen.getByText("Crie, edite e gerencie suas aplicações."),
      ).toBeInTheDocument();
    });
  });
});
