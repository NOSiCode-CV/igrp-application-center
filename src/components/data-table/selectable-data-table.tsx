"use client";

import type React from "react";
import { useId } from "react";

import {
  Button,
  IGRPIcon,
  Label,
  Pagination,
  PaginationContent,
  PaginationItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@igrp/igrp-framework-react-design-system";
import {
  type ColumnDef,
  columnFilteringFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  type FilterFn,
  filterFns,
  flexRender,
  type RowData,
  rowPaginationFeature,
  rowSelectionFeature,
  type Table as TanstackTable,
  tableFeatures,
} from "@tanstack/react-table";
import { useTranslations } from "next-intl";

/** TanStack v9 registers an API only with its feature: these are the ones the selection dialogs use. */
export const selectableTableFeatures = tableFeatures({
  columnFilteringFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns,
});

type SelectableFeatures = typeof selectableTableFeatures;
export type SelectableColumnDef<TData extends RowData> = ColumnDef<
  SelectableFeatures,
  TData
>;
export type SelectableFilterFn<TData extends RowData> = FilterFn<
  SelectableFeatures,
  TData
>;

export interface SelectableDataTableProps<TData extends RowData> {
  table: TanstackTable<SelectableFeatures, TData>;
  columnCount: number;
  emptyMessage?: string;
  rowsPerPageLabel?: string;
  pageSizes?: number[];
}

export function SelectableDataTable<TData extends RowData>({
  table,
  columnCount,
  emptyMessage: emptyMessageProp,
  rowsPerPageLabel: rowsPerPageLabelProp,
  pageSizes = [5, 10],
}: SelectableDataTableProps<TData>): React.JSX.Element {
  const t = useTranslations("common.dataTable");
  const emptyMessage = emptyMessageProp ?? t("empty");
  const rowsPerPageLabel = rowsPerPageLabelProp ?? t("rowsPerPage");
  const id = useId();

  const { pageIndex, pageSize } = table.store.state.pagination;
  const rowCount = table.getRowCount();
  const start = pageIndex * pageSize + 1;
  const end = Math.min(Math.max(pageIndex * pageSize + pageSize, 0), rowCount);

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-background overflow-hidden rounded-md border">
        <Table className="table-fixed">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    style={{ width: `${header.getSize()}px` }}
                    className="h-12"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columnCount} className="h-24 text-center">
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center grow justify-end gap-3">
          <Label htmlFor={`${id}-per-page`} className="max-sm:sr-only">
            {rowsPerPageLabel}
          </Label>
          <Select
            value={pageSize.toString()}
            onValueChange={(value) => table.setPageSize(Number(value))}
          >
            <SelectTrigger
              id={`${id}-per-page`}
              className="w-fit whitespace-nowrap"
            >
              <SelectValue placeholder={t("pageSizePlaceholder")} />
            </SelectTrigger>
            <SelectContent className="[&_*[role=option]]:ps-2 [&_*[role=option]]:pe-8 [&_*[role=option]>span]:start-auto [&_*[role=option]>span]:end-2">
              {pageSizes.map((ps) => (
                <SelectItem key={ps} value={ps.toString()}>
                  {ps}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="text-muted-foreground flex text-sm whitespace-nowrap">
          <p
            className="text-muted-foreground text-sm whitespace-nowrap"
            aria-live="polite"
          >
            <span className="text-foreground">
              {start}-{end}
            </span>{" "}
            {t("range")}{" "}
            <span className="text-foreground">{rowCount.toString()}</span>
          </p>
        </div>

        <div>
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <Button
                  size="icon"
                  variant="outline"
                  className="disabled:pointer-events-none disabled:opacity-50"
                  onClick={() => table.firstPage()}
                  disabled={!table.getCanPreviousPage()}
                  aria-label={t("first")}
                >
                  <IGRPIcon iconName="ChevronFirst" aria-hidden />
                </Button>
              </PaginationItem>
              <PaginationItem>
                <Button
                  size="icon"
                  variant="outline"
                  className="disabled:pointer-events-none disabled:opacity-50"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                  aria-label={t("previous")}
                >
                  <IGRPIcon iconName="ChevronLeft" aria-hidden />
                </Button>
              </PaginationItem>
              <PaginationItem>
                <Button
                  size="icon"
                  variant="outline"
                  className="disabled:pointer-events-none disabled:opacity-50"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                  aria-label={t("next")}
                >
                  <IGRPIcon iconName="ChevronRight" aria-hidden />
                </Button>
              </PaginationItem>
              <PaginationItem>
                <Button
                  size="icon"
                  variant="outline"
                  className="disabled:pointer-events-none disabled:opacity-50"
                  onClick={() => table.lastPage()}
                  disabled={!table.getCanNextPage()}
                  aria-label={t("last")}
                >
                  <IGRPIcon iconName="ChevronLast" aria-hidden />
                </Button>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </div>
    </div>
  );
}
