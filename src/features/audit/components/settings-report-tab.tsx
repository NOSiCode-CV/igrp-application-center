"use client";

import { type ReactNode, useEffect, useMemo } from "react";

import {
  IGRPInlineError,
  IGRPServerDataTable,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { useUsers } from "@/features/users/use-users";

import {
  useSettingsAreaOptions,
  useSettingsEntityTypeOptions,
  useSettingsOperationOptions,
} from "../lib/i18n";
import {
  clearFilters,
  hasFilters,
  nextSort,
  PAGE_SIZES,
  type ReportFilterKey,
  type ReportQuery,
  withFilter,
  withPage,
  withSize,
  withSort,
} from "../lib/report-query";
import { useRedirectOnUnauthorized, useSettingsReport } from "../use-audit";
import {
  ExactMatchInput,
  FilterCombobox,
  FilterSelect,
} from "./filter-controls";
import { ReportEmptyState } from "./report-empty-state";
import { useReportPagination } from "./report-pager";
import { ReportQueryPanel } from "./report-query-panel";
import { ReportTableSkeleton } from "./report-table-skeleton";
import {
  renderSettingsDetail,
  settingsColumns,
  settingsRowCanExpand,
} from "./settings-report-columns";

/* Rows are keyed by index and autoResetExpanded is false (DS default), so with
   keepPreviousData the same table instance survives a page/filter change and
   an expanded row index stays expanded, now showing a different event's diff.
   Remounting the table per selection (same shape as auditKeys.report, plus the sort) resets
   the expanded state along with the data. */
function tableKey(query: ReportQuery): string {
  return JSON.stringify({
    range: query.range,
    page: query.page,
    size: query.size,
    filters: query.filters,
    sort: query.sort,
  });
}

interface ReportTabProps {
  query: ReportQuery;
  onQueryChange: (next: ReportQuery) => void;
}

interface ReportTabViewProps extends ReportTabProps {
  /** The shared period control, shown at the top of the query panel. */
  period?: ReactNode;
}

function SettingsReportFilterBar({ query, onQueryChange }: ReportTabProps) {
  const t = useTranslations("audit");
  const areaOptions = useSettingsAreaOptions();
  const operationOptions = useSettingsOperationOptions();
  const entityTypeOptions = useSettingsEntityTypeOptions();
  const { data: users } = useUsers();
  const userOptions = useMemo(
    () =>
      (users ?? []).map((u) => ({
        label: u.name ? `${u.name} (${u.email})` : u.email,
        value: u.username ?? u.email,
      })),
    [users],
  );

  const set = (key: ReportFilterKey) => (value: string | undefined) =>
    onQueryChange(withFilter(query, key, value));

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <FilterCombobox
        id="settings-performed-by"
        label={t("fields.performedBy")}
        options={userOptions}
        value={query.filters.performedBy}
        onChange={set("performedBy")}
      />
      <FilterSelect
        id="settings-area"
        label={t("fields.area")}
        options={areaOptions}
        value={query.filters.area}
        onChange={set("area")}
      />
      <FilterSelect
        id="settings-operation"
        label={t("fields.operation")}
        options={operationOptions}
        value={query.filters.operation}
        onChange={set("operation")}
      />
      <FilterSelect
        id="settings-entity-type"
        label={t("fields.type")}
        options={entityTypeOptions}
        value={query.filters.entityType}
        onChange={set("entityType")}
      />
      <ExactMatchInput
        id="settings-entity-name"
        label={t("fields.entity")}
        placeholder={t("filters.entityPlaceholder")}
        value={query.filters.entityName}
        onCommit={set("entityName")}
      />
    </div>
  );
}

export function SettingsReportTab({
  query,
  onQueryChange,
  period,
}: ReportTabViewProps) {
  const t = useTranslations("audit");
  const {
    data,
    error,
    isPending,
    isPlaceholderData,
    isError,
    isFetching,
    refetch,
  } = useSettingsReport(query);
  const rows = useMemo(() => data?.content ?? [], [data]);
  const columns = useMemo(
    () =>
      settingsColumns(t, query.sort, (field) =>
        onQueryChange(withSort(query, nextSort(query, field))),
      ),
    [t, query, onQueryChange],
  );
  useRedirectOnUnauthorized(error);
  const paging = useReportPagination(query, data, isFetching, onQueryChange);
  const areaOptions = useSettingsAreaOptions();
  const operationOptions = useSettingsOperationOptions();
  const entityTypeOptions = useSettingsEntityTypeOptions();
  const f = query.filters;
  const labelOf = (
    options: readonly { value: string; label: string }[],
    value: string,
  ) => options.find((o) => o.value === value)?.label ?? value;
  const applied = [
    f.performedBy && { label: t("fields.performedBy"), value: f.performedBy },
    f.area && { label: t("fields.area"), value: labelOf(areaOptions, f.area) },
    f.operation && {
      label: t("fields.operation"),
      value: labelOf(operationOptions, f.operation),
    },
    f.entityType && {
      label: t("fields.type"),
      value: labelOf(entityTypeOptions, f.entityType),
    },
    f.entityName && { label: t("fields.entity"), value: f.entityName },
  ].filter((x): x is { label: string; value: string } => !!x);

  useEffect(() => {
    if (
      data &&
      data.content.length === 0 &&
      data.totalElements > 0 &&
      query.page > 0
    ) {
      onQueryChange(withPage(query, 0));
    }
  }, [data, query, onQueryChange]);

  return (
    <div className="flex flex-col gap-4">
      <ReportQueryPanel
        period={period}
        filters={
          <SettingsReportFilterBar
            query={query}
            onQueryChange={onQueryChange}
          />
        }
        range={query.range}
        filterCount={Object.keys(query.filters).length}
        applied={applied}
        onClearFilters={() => onQueryChange(clearFilters(query))}
      />
      {isError ? (
        <IGRPInlineError
          title={t("error.settings")}
          message={t("error.message")}
          onRetry={() => refetch()}
        />
      ) : isPending || isPlaceholderData ? (
        // A new period, filter or page is loading: `keepPreviousData` would
        // otherwise keep the old rows on screen under the new selection.
        // Background refetches of the same selection keep showing the rows.
        <ReportTableSkeleton />
      ) : rows.length === 0 ? (
        <ReportEmptyState
          filtered={hasFilters(query)}
          onClearFilters={() => onQueryChange(clearFilters(query))}
        />
      ) : (
        <>
          <IGRPServerDataTable
            key={tableKey(query)}
            columns={columns}
            data={rows}
            tableHeaderClassName="bg-muted"
            getRowCanExpand={settingsRowCanExpand}
            renderSubComponent={renderSettingsDetail}
            {...paging}
          />
        </>
      )}
    </div>
  );
}
