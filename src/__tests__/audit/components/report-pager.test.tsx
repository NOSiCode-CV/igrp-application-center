import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useReportPagination } from "@/features/audit/components/report-pager";
import {
  type ReportQuery,
  withPage,
  withSize,
} from "@/features/audit/lib/report-query";

import { renderWithIntl } from "../../helpers/intl";

// The report pages on the server: the URL query holds page and size, and the
// DS pager (IGRPServerDataTable) gets them through useReportPagination.
const query = { page: 2, size: 20 } as ReportQuery;

function Probe({
  onQueryChange,
  isFetching = false,
}: {
  onQueryChange: (next: ReportQuery) => void;
  isFetching?: boolean;
}) {
  const p = useReportPagination(
    query,
    { totalElements: 12345, totalPages: 618 },
    isFetching,
    onQueryChange,
  );
  return (
    <div>
      <span data-testid="state">
        {JSON.stringify({
          pagination: p.pagination,
          sizes: p.pageSizeOptions,
          firstLast: p.showFirstLast,
          pending: p.paginationPending,
          noun: p.itemNoun,
        })}
      </span>
      <button type="button" onClick={() => p.onPaginationChange(5, 20)}>
        page
      </button>
      <button type="button" onClick={() => p.onPaginationChange(0, 50)}>
        size
      </button>
    </div>
  );
}

const state = () => JSON.parse(screen.getByTestId("state").textContent ?? "{}");

describe("useReportPagination", () => {
  it("passes the URL page and the API totals to the DS pager", () => {
    renderWithIntl(<Probe onQueryChange={vi.fn()} />);
    expect(state()).toEqual({
      pagination: {
        pageIndex: 2,
        pageSize: 20,
        totalElements: 12345,
        totalPages: 618,
      },
      sizes: [20, 50, 100],
      firstLast: true,
      pending: false,
      noun: { one: "evento", other: "eventos" },
    });
  });

  it("disables the pager while the next page loads", () => {
    renderWithIntl(<Probe onQueryChange={vi.fn()} isFetching />);
    expect(state().pending).toBe(true);
  });

  it("moves the page, or starts a new size again at the first page", () => {
    const onQueryChange = vi.fn();
    renderWithIntl(<Probe onQueryChange={onQueryChange} />);
    screen.getByRole("button", { name: "page" }).click();
    expect(onQueryChange).toHaveBeenLastCalledWith(withPage(query, 5));
    screen.getByRole("button", { name: "size" }).click();
    expect(onQueryChange).toHaveBeenLastCalledWith(withSize(query, 50));
  });
});
