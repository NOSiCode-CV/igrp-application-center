import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

type MockProps = {
  children?: React.ReactNode;
  [key: string]: unknown;
};

vi.mock("@igrp/igrp-framework-react-design-system", async () => {
  const React = require("react");
  return {
    ...(await vi.importActual<object>(
      "@igrp/igrp-framework-react-design-system",
    )),
    IGRPButton: ({ children, ...props }: MockProps) =>
      React.createElement("button", { type: "button", ...props }, children),
    IGRPIcon: (props: MockProps) =>
      React.createElement("span", { "data-icon": true, ...props }),
    Input: (props: MockProps) => React.createElement("input", { ...props }),
  };
});

import { ApplicationsToolbar } from "@/features/applications/components/applications-toolbar";

describe("ApplicationsToolbar", () => {
  const baseProps = {
    searchTerm: "",
    onSearchChange: () => {},
    statusFilter: [],
    onStatusFilterChange: () => {},
    onClearFilters: () => {},
  };

  it("exposes an accessible name for the search field", () => {
    render(<ApplicationsToolbar {...baseProps} />);
    expect(
      screen.getByRole("searchbox", { name: /pesquisar aplicações/i }),
    ).toBeInTheDocument();
  });

  it("reports what the user types", async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    render(
      <ApplicationsToolbar {...baseProps} onSearchChange={onSearchChange} />,
    );

    await user.type(screen.getByRole("searchbox"), "p");

    expect(onSearchChange).toHaveBeenCalledWith("p");
  });

  it("hides the clear button while nothing is filtered", () => {
    render(<ApplicationsToolbar {...baseProps} />);
    expect(
      screen.queryByRole("button", { name: /^limpar$/i }),
    ).not.toBeInTheDocument();
  });

  it("drops the search term and the status selection in one press", async () => {
    const user = userEvent.setup();
    const onClearFilters = vi.fn();
    render(
      <ApplicationsToolbar
        {...baseProps}
        searchTerm="portal"
        statusFilter={["ACTIVE"]}
        onClearFilters={onClearFilters}
      />,
    );

    await user.click(screen.getByRole("button", { name: /^limpar$/i }));

    expect(onClearFilters).toHaveBeenCalledTimes(1);
  });
});
