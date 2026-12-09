// The shell chrome (brand, switchers) now lives in useInviteChrome; the layout
// only provides data and toasts.
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/providers/query-provider", () => ({
  IGRPQueryProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@igrp/igrp-framework-react-design-system", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  IGRPToaster: () => <div data-testid="toaster" />,
}));

import InviteLayout from "@/app/(invite)/layout";

describe("InviteLayout", () => {
  it("renders children and the toaster, with no brand or switchers", () => {
    const { container } = render(<InviteLayout>content</InviteLayout>);
    expect(screen.getByText("content")).toBeTruthy();
    expect(screen.getByTestId("toaster")).toBeTruthy();
    expect(container.querySelector(".fixed")).toBeNull();
  });
});
