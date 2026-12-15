import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const departments = {
  data: [
    { id: 1, code: "FIN", name: "Finance", parentCode: null },
    { id: 2, code: "MKT", name: "Marketing", parentCode: null },
  ],
  isLoading: false,
  error: null,
};

vi.mock("@/features/users/use-users", () => ({
  useCurrentUserDepartments: () => departments,
  useUserDepartments: () => departments,
}));

import { DepartmentListSimple } from "@/features/departments/components/dept-list-simple-container";
import en from "@/i18n/messages/en.json";

import { renderWithIntl } from "../helpers/intl";

afterEach(cleanup);

describe("DepartmentListSimple search", () => {
  it("shows every item again when the search is cleared", () => {
    renderWithIntl(<DepartmentListSimple />, { locale: "en" });
    const search = screen.getByRole("searchbox", {
      name: en.departments.simple.searchPlaceholder,
    });
    fireEvent.change(search, { target: { value: "market" } });
    expect(screen.queryByText("Finance")).toBeNull();
    expect(screen.getByText("Marketing")).toBeTruthy();
    fireEvent.change(search, { target: { value: "" } });
    expect(screen.getByText("Finance")).toBeTruthy();
    expect(screen.getByText("Marketing")).toBeTruthy();
  });

  it("keeps the search visible when the term matches nothing", () => {
    renderWithIntl(<DepartmentListSimple />, { locale: "en" });
    const search = screen.getByRole("searchbox");
    fireEvent.change(search, { target: { value: "zzz" } });
    expect(screen.getByRole("searchbox")).toBeTruthy();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
    expect(screen.getByText("Finance")).toBeTruthy();
  });
});

// The link pointed at /departments, a route that does not exist (404).
describe("DepartmentListSimple links", () => {
  it("opens the departments page", () => {
    renderWithIntl(<DepartmentListSimple />, { locale: "en" });
    expect(screen.getByRole("link", { name: /Finance/ })).toHaveAttribute(
      "href",
      "/settings/departments",
    );
  });
});
