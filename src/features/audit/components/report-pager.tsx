"use client";

import type {
  IGRPDataTableItemNoun,
  IGRPServerPaginationState,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import {
  PAGE_SIZES,
  type ReportQuery,
  withPage,
  withSize,
} from "../lib/report-query";

/**
 * The report's server pagination as IGRPServerDataTable props: page and size
 * live in the URL query, the totals come from the API page, and the controls
 * stay off while the next page loads.
 */
export function useReportPagination(
  query: ReportQuery,
  page: { totalElements: number; totalPages: number } | undefined,
  isFetching: boolean,
  onQueryChange: (next: ReportQuery) => void,
): {
  pagination: IGRPServerPaginationState;
  onPaginationChange: (pageIndex: number, pageSize: number) => void;
  pageSizeOptions: number[];
  paginationType: "numeric";
  showFirstLast: true;
  itemNoun: IGRPDataTableItemNoun;
  paginationPending: boolean;
} {
  const t = useTranslations("audit.pager");
  return {
    pagination: {
      pageIndex: query.page,
      pageSize: query.size,
      totalElements: page?.totalElements ?? 0,
      totalPages: page?.totalPages ?? 0,
    },
    // A new size starts again at the first page (withSize); else move the page.
    onPaginationChange: (pageIndex, pageSize) =>
      onQueryChange(
        pageSize !== query.size
          ? withSize(query, pageSize)
          : withPage(query, pageIndex),
      ),
    pageSizeOptions: [...PAGE_SIZES],
    paginationType: "numeric",
    showFirstLast: true,
    itemNoun: { one: t("itemOne"), other: t("itemOther") },
    paginationPending: isFetching,
  };
}
