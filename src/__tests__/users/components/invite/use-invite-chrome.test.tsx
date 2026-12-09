import { IGRPAuthCardLayout } from "@igrp/igrp-framework-react-design-system";
import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithIntl } from "@/__tests__/helpers/intl";

const branding = vi.hoisted(() => ({ wide: undefined as unknown }));

vi.mock("@igrp/framework-next-ui", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useIGRPBranding: () => ({ logos: { wide: branding.wide } }),
  IGRPTemplateModeSwitcher: () => null,
  IGRPTemplateImage: ({ alt }: { alt: string }) => <img alt={alt} />,
}));
vi.mock("@/i18n/session-locale-switcher", () => ({
  SessionLocaleSwitcher: () => <div data-testid="session-switcher" />,
}));

import { useInviteChrome } from "@/features/users/components/invite/use-invite-chrome";

function Screen() {
  return (
    <IGRPAuthCardLayout {...useInviteChrome()} title="x">
      y
    </IGRPAuthCardLayout>
  );
}

describe("useInviteChrome", () => {
  beforeEach(() => {
    branding.wide = undefined;
  });

  it("falls back to the platform mark without a wide logo", () => {
    renderWithIntl(<Screen />);
    expect(screen.getByText("Centro de Aplicações")).toBeTruthy();
    expect(screen.getByText("Horizon")).toBeTruthy();
  });

  it("shows the wide logo when set", () => {
    branding.wide = { light: "/l.png" };
    renderWithIntl(<Screen />);
    expect(
      screen.getByRole("img", { name: "Logótipo da organização" }),
    ).toBeTruthy();
    expect(screen.getByText("Centro de Aplicações")).toBeTruthy();
  });

  it("puts the session-aware locale switcher in the controls", () => {
    renderWithIntl(<Screen />);
    expect(screen.getByTestId("session-switcher")).toBeTruthy();
  });
});
