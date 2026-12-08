"use client";

import { useMemo } from "react";

import {
  IGRPButton,
  IGRPCombobox,
  IGRPFacetFilter,
  IGRPListToolbarSearch,
  type IGRPOptionsProps,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

export interface ServiceAccountFilters {
  search: string;
  /** Application code, "—" for accounts without one, "" for all. */
  application: string;
  status: string[];
}

export const EMPTY_SERVICE_ACCOUNT_FILTERS: ServiceAccountFilters = {
  search: "",
  application: "",
  status: [],
};

export function ServiceAccountToolbar({
  filters,
  onFiltersChange,
  applicationOptions,
  statusCounts,
  disabled = false,
}: {
  filters: ServiceAccountFilters;
  onFiltersChange: (next: ServiceAccountFilters) => void;
  applicationOptions: IGRPOptionsProps[];
  statusCounts: Record<string, number>;
  disabled?: boolean;
}) {
  const t = useTranslations("serviceAccounts");
  const statusOptions = useMemo(
    () => [
      { value: "ACTIVE", label: t("toolbar.statusActive") },
      { value: "INACTIVE", label: t("toolbar.statusInactive") },
    ],
    [t],
  );
  const isFiltered =
    filters.search !== "" ||
    filters.application !== "" ||
    filters.status.length > 0;
  const set = <K extends keyof ServiceAccountFilters>(
    key: K,
    value: ServiceAccountFilters[K],
  ) => onFiltersChange({ ...filters, [key]: value });

  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-start">
      <IGRPListToolbarSearch
        value={filters.search}
        onValueChange={(v) => set("search", v)}
        placeholder={t("toolbar.searchPlaceholder")}
      />
      <div className="flex flex-wrap items-start gap-2">
        {/* Same control and width as the Clientes OAuth tab: outside a
              form IGRPCombobox puts `className` on the trigger, so the width
              goes on this wrapper. */}
        <div className="w-60">
          {/* The combobox trigger shows the chosen value, so it needs a name of its own. */}
          <label
            htmlFor="service-accounts-application-filter"
            className="sr-only"
          >
            {t("toolbar.application")}
          </label>
          <IGRPCombobox
            variant="single"
            showSearch
            options={applicationOptions}
            value={filters.application}
            onChange={(v) => set("application", typeof v === "string" ? v : "")}
            id="service-accounts-application-filter"
            placeholder={t("toolbar.application")}
            searchText={t("toolbar.applicationSearch")}
            selectLabel={t("toolbar.applicationEmpty")}
            disabled={disabled}
          />
        </div>
        <IGRPFacetFilter
          label={t("shared.status")}
          options={statusOptions.map((o) => ({
            ...o,
            count: statusCounts?.[o.value],
          }))}
          value={filters.status}
          onValueChange={(v) => set("status", v)}
          disabled={disabled}
        />
        {isFiltered && !disabled ? (
          <IGRPButton
            variant="ghost"
            showIcon
            iconName="X"
            onClick={() => onFiltersChange(EMPTY_SERVICE_ACCOUNT_FILTERS)}
          >
            {t("toolbar.clear")}
          </IGRPButton>
        ) : null}
      </div>
    </div>
  );
}
