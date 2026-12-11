import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

// The tab lives in the URL (so the view is linkable), which the global
// next/navigation stub cannot model (searchParams frozen empty). Drive a real
// query string here instead.
const searchParamsStore = { current: new URLSearchParams() };
const subscribers = new Set<() => void>();

vi.mock("next/navigation", () => ({
  usePathname: () => "/settings/users/u1",
  useSearchParams: () => {
    const React = require("react");
    return React.useSyncExternalStore(
      (cb: () => void) => {
        subscribers.add(cb);
        return () => subscribers.delete(cb);
      },
      () => searchParamsStore.current,
      () => searchParamsStore.current,
    );
  },
}));

import { UserDetailsTabs } from "@/features/users/components/user-details-tabs";

import { IntlWrapper } from "../../helpers/intl";

vi.mock("@/features/users/components/user-role-list", () => ({
  default: () => <div data-testid="role-list" />,
}));
vi.mock("@/features/departments/components/dept-list-simple-container", () => ({
  DepartmentListSimple: () => <div data-testid="dept-list" />,
}));
vi.mock("@/features/users/components/user-applications", () => ({
  default: () => <div data-testid="apps" />,
}));
vi.mock("@/features/users/components/user-signature", () => ({
  default: () => <div data-testid="signature" />,
}));
vi.mock("@/features/users/components/user-audit-tab", () => ({
  UserAuditLogTab: () => <div data-testid="audit" />,
}));
vi.mock("@/features/users/components/user-metadata-panel", () => ({
  UserMetadataPanel: () => <div data-testid="metadata" />,
}));
vi.mock("@/features/users/components/user-sessions-tab", () => ({
  UserSessionsTab: () => <div data-testid="sessions" />,
}));

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      <IntlWrapper>{children}</IntlWrapper>
    </QueryClientProvider>
  );
}

const shell = {
  back: { href: "/settings/users", label: "Voltar a Utilizadores" },
  entity: { title: "Ana" },
};

describe("UserDetailsTabs lazy mounting", () => {
  // biome-ignore lint/suspicious/noExplicitAny: <any is not recommmend to use>
  const user = { id: "u1", username: "u1" } as any;

  beforeEach(() => {
    searchParamsStore.current = new URLSearchParams();
  });

  it("mounts only the active tab on initial render", () => {
    render(<UserDetailsTabs user={user} {...shell} />, { wrapper });
    expect(screen.getByTestId("role-list")).toBeInTheDocument();
    expect(screen.queryByTestId("audit")).not.toBeInTheDocument();
    expect(screen.queryByTestId("metadata")).not.toBeInTheDocument();
  });

  it("links each tab to ?tab=<value>", () => {
    render(<UserDetailsTabs user={user} {...shell} />, { wrapper });
    expect(screen.getByRole("link", { name: /auditoria/i })).toHaveAttribute(
      "href",
      "?tab=audit",
    );
    expect(screen.getByRole("link", { name: /metadados/i })).toHaveAttribute(
      "href",
      "?tab=metadata",
    );
  });

  it("marks only the requested tab current", () => {
    searchParamsStore.current = new URLSearchParams("tab=metadata");
    render(<UserDetailsTabs user={user} {...shell} />, { wrapper });
    expect(screen.getByRole("link", { name: /metadados/i })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: /auditoria/i }),
    ).not.toHaveAttribute("aria-current");
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ana");
  });

  it("shows no stale pending state after a click and Back", async () => {
    const setTab = (q: string) =>
      act(() => {
        searchParamsStore.current = new URLSearchParams(q);
        for (const cb of subscribers) cb();
      });
    render(<UserDetailsTabs user={user} {...shell} />, { wrapper });
    await userEvent.click(screen.getByRole("link", { name: /auditoria/i }));
    await setTab("tab=audit"); // URL follows the click
    await setTab(""); // browser Back
    expect(screen.getByRole("link", { name: /perfis/i })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: /auditoria/i }),
    ).not.toHaveAttribute("aria-current");
    expect(screen.getByTestId("role-list")).toBeInTheDocument();
  });

  it("opens the tab named in the URL", () => {
    searchParamsStore.current = new URLSearchParams("tab=metadata");
    render(<UserDetailsTabs user={user} {...shell} />, { wrapper });
    expect(screen.getByTestId("metadata")).toBeInTheDocument();
    expect(screen.queryByTestId("role-list")).not.toBeInTheDocument();
  });

  it("falls back to the first tab when the URL names an unknown tab", () => {
    searchParamsStore.current = new URLSearchParams("tab=nope");
    render(<UserDetailsTabs user={user} {...shell} />, { wrapper });
    expect(screen.getByTestId("role-list")).toBeInTheDocument();
  });
});
