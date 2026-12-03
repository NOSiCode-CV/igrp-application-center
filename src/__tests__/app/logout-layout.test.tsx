// Cross-site arrivals at /logout must confirm with a click (CSRF, finding F4);
// in-app arrivals and the onSessionExpired redirect still log out on load.
import type { ReactElement } from "react";

import { fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithIntl } from "@/__tests__/helpers/intl";

const fetchSite = { value: null as string | null };
const isTokenExpiredOrFailed = vi.fn();
const serverSession = vi.fn();
const getLogoutUrl = vi.fn(() => new Promise<string | null>(() => {}));

vi.mock("next/headers", () => ({
  headers: async () =>
    new Headers(fetchSite.value ? { "sec-fetch-site": fetchSite.value } : {}),
}));
vi.mock("@/lib/auth", () => ({
  auth: { isTokenExpiredOrFailed },
  serverSession,
}));
vi.mock("@/actions/igrp/auth", () => ({
  getLogoutUrl,
  markHostLogout: vi.fn(async () => {}),
}));
vi.mock("@igrp/framework-next-auth/client", () => ({ signOut: vi.fn() }));
vi.mock("@igrp/framework-next-ui", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  IGRPTemplateLoading: ({ text }: { text: string }) => <p>{text}</p>,
}));

// Same logic as the framework's isTokenExpiredOrFailed (10s grace).
function frameworkIsTokenExpiredOrFailed(token: {
  expiresAt?: number;
  error?: string;
}) {
  const expired =
    token.expiresAt !== undefined && token.expiresAt <= Date.now() + 10_000;
  return expired || token.error === "RefreshAccessTokenError";
}

// Inside the onSessionExpired band: past middleware's 10s grace, inside the
// framework's 60s refresh buffer.
const inBand = () => Date.now() + 30_000;

beforeEach(() => {
  vi.resetModules(); // re-arms the module-scoped logoutStarted guard
  vi.useFakeTimers(); // keeps the flow's watchdog timers from firing
  vi.clearAllMocks();
  fetchSite.value = null;
  isTokenExpiredOrFailed.mockImplementation(frameworkIsTokenExpiredOrFailed);
  serverSession.mockResolvedValue({ expiresAt: Date.now() + 3_600_000 });
});
afterEach(() => vi.useRealTimers());

async function autoStartFor(site: string | null): Promise<boolean> {
  fetchSite.value = site;
  const { default: LogoutLayout } = await import("@/app/(auth)/logout/layout");
  const element = (await LogoutLayout({ children: null })) as ReactElement<{
    autoStart: boolean;
  }>;
  return element.props.autoStart;
}

describe("logout layout CSRF gate", () => {
  it.each(["cross-site", "same-site"])(
    "asks to confirm a %s arrival",
    async (site) => {
      expect(await autoStartFor(site)).toBe(false);
    },
  );

  it("runs a same-origin arrival on load", async () => {
    expect(await autoStartFor("same-origin")).toBe(true);
  });

  it("asks to confirm a cross-site arrival with no session", async () => {
    serverSession.mockResolvedValue(null);
    expect(await autoStartFor("cross-site")).toBe(false);
  });

  it("keeps a typed-URL arrival with a live session gated", async () => {
    expect(await autoStartFor("none")).toBe(false);
    expect(await autoStartFor(null)).toBe(false);
  });

  it("keeps a typed-URL arrival with no session gated", async () => {
    serverSession.mockResolvedValue(null);
    expect(await autoStartFor("none")).toBe(false);
  });

  it("runs the onSessionExpired redirect on load (refresh failed, token in band)", async () => {
    serverSession.mockResolvedValue({
      expiresAt: inBand(),
      error: "RefreshAccessTokenError",
    });
    expect(await autoStartFor("none")).toBe(true);
  });

  it("runs it on load in Redis-store mode, where the hydrated token carries the error", async () => {
    serverSession.mockResolvedValue({ error: "RefreshAccessTokenError" });
    expect(await autoStartFor(null)).toBe(true);
  });

  it("runs on load when the session expires inside the 10s grace", async () => {
    serverSession.mockResolvedValue({ expiresAt: Date.now() + 5_000 });
    expect(await autoStartFor("none")).toBe(true);
  });

  it("keeps a session expiring in the refresh buffer, with no error, gated", async () => {
    serverSession.mockResolvedValue({ expiresAt: inBand() });
    expect(await autoStartFor("none")).toBe(false);
  });

  it("keeps a session with no expiry and no error gated", async () => {
    serverSession.mockResolvedValue({});
    expect(await autoStartFor("none")).toBe(false);
  });

  it("never auto-starts a cross-site arrival, even with a dead session", async () => {
    serverSession.mockResolvedValue({ error: "RefreshAccessTokenError" });
    expect(await autoStartFor("cross-site")).toBe(false);
  });
});

describe("LogoutConfirm with the logout page", () => {
  async function renderConfirm(autoStart: boolean) {
    const { LogoutConfirm } = await import(
      "@/app/(auth)/logout/logout-confirm"
    );
    const { default: LogoutPage } = await import("@/app/(auth)/logout/page");
    return renderWithIntl(
      <LogoutConfirm autoStart={autoStart}>
        <LogoutPage />
      </LogoutConfirm>,
      { locale: "en" },
    );
  }

  it("starts the logout on mount when autoStart is set", async () => {
    await renderConfirm(true);
    expect(getLogoutUrl).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Sign out" })).toBeNull();
  });

  it("waits for the click, starts once, and does not start again on remount", async () => {
    const { unmount } = await renderConfirm(false);
    expect(getLogoutUrl).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(getLogoutUrl).toHaveBeenCalledTimes(1);

    unmount();
    await renderConfirm(true);
    expect(getLogoutUrl).toHaveBeenCalledTimes(1);
  });
});
