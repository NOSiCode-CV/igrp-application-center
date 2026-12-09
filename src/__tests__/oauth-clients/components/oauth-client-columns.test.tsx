import type { ServiceAccountDTO } from "@igrp/platform-access-management-client-ts";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CopyClientIdButton } from "@/features/accounts/components/account-cells";
import { OAuthClientRowActions } from "@/features/oauth-clients/components/oauth-client-columns";

const base = {
  id: "u1",
  clientId: "etl-runner-m2m",
  clientName: "Nightly ETL",
  active: true,
  accessTokenTtl: 1,
  refreshTokenTtl: 1,
  authorizationCodeTtl: 1,
  scopes: [],
  redirectUris: [],
  grantTypes: ["client_credentials"],
};
const handlers = {
  onToggleActive: vi.fn(),
  onDelete: vi.fn(),
  onCopy: vi.fn(),
};

beforeEach(() => vi.clearAllMocks());

describe("OAuthClientRowActions", () => {
  it("copy button is 32 px (icon-sm)", () => {
    render(<CopyClientIdButton clientId="etl-runner-m2m" onCopy={vi.fn()} />);
    expect(screen.getByRole("button")).toHaveAttribute("data-size", "icon-sm");
  });

  it("hides delete when a service account is linked", async () => {
    const linked = {
      id: "sa1",
      name: "Nightly Invoice ETL",
    } as ServiceAccountDTO;
    render(
      <OAuthClientRowActions
        row={{ ...base, linkedAccount: linked }}
        {...handlers}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Ações para Nightly ETL" }),
    );
    expect(
      screen.queryByRole("menuitem", { name: /Eliminar/ }),
    ).not.toBeInTheDocument();
  });

  it("hides delete while service accounts could not be checked", async () => {
    render(<OAuthClientRowActions row={base} {...handlers} linkUnknown />);
    await userEvent.click(
      screen.getByRole("button", { name: "Ações para Nightly ETL" }),
    );
    expect(
      screen.queryByRole("menuitem", { name: /Eliminar/ }),
    ).not.toBeInTheDocument();
  });

  it("offers delete when nothing is linked", async () => {
    render(<OAuthClientRowActions row={base} {...handlers} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Ações para Nightly ETL" }),
    );
    await userEvent.click(screen.getByRole("menuitem", { name: "Eliminar" }));
    expect(handlers.onDelete).toHaveBeenCalled();
  });

  // Known DS gap: Radix skips disabled items in arrow-key focus, so keyboard-only
  // users do not reach this item or hear the reason (shortcut in the columns file).
  it("blocks activation while the link state is unknown (keyboard reach is a known DS gap)", async () => {
    render(<OAuthClientRowActions row={base} {...handlers} linkUnknown />);
    await userEvent.click(
      screen.getByRole("button", { name: "Ações para Nightly ETL" }),
    );
    const toggle = screen.getByRole("menuitem", { name: /Desativar/ });
    expect(toggle).toHaveAttribute("aria-disabled", "true");
    expect(toggle).toHaveAccessibleDescription(
      "Não foi possível verificar se existe uma conta de serviço.",
    );
    await userEvent.click(toggle);
    expect(handlers.onToggleActive).not.toHaveBeenCalled();
  });

  it("offers Ativar on an inactive client", async () => {
    render(
      <OAuthClientRowActions row={{ ...base, active: false }} {...handlers} />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Ações para Nightly ETL" }),
    );
    expect(
      screen.getByRole("menuitem", { name: "Ativar" }),
    ).toBeInTheDocument();
  });
});
