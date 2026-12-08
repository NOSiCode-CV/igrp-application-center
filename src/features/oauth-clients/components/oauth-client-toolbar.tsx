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

import { useStatusOptions } from "@/i18n/status";

export interface OAuthClientFilters {
  search: string;
  kind: string[];
  /** Application code, "—" for clients without one, "" for all. */
  application: string;
  status: string[];
}

export const EMPTY_OAUTH_CLIENT_FILTERS: OAuthClientFilters = {
  search: "",
  kind: [],
  application: "",
  status: [],
};

type FacetKey = "kind" | "status";

interface OAuthClientToolbarProps {
  filters: OAuthClientFilters;
  onFiltersChange: (next: OAuthClientFilters) => void;
  applicationOptions: IGRPOptionsProps[];
  /** How many clients carry each option, per facet. */
  counts: Record<FacetKey, Record<string, number>>;
  disabled?: boolean;
}

export function OAuthClientToolbar({
  filters,
  onFiltersChange,
  applicationOptions,
  counts,
  disabled = false,
}: OAuthClientToolbarProps) {
  const t = useTranslations("oauthClients");
  const tc = useTranslations("common.actions");
  const statusOptions = useStatusOptions();
  const kindOptions = useMemo(
    () => [
      { value: "web", label: t("kind.web") },
      { value: "machine", label: t("kind.machine") },
    ],
    [t],
  );
  const isFiltered =
    filters.search !== "" ||
    filters.kind.length > 0 ||
    filters.application !== "" ||
    filters.status.length > 0;

  const set = <K extends keyof OAuthClientFilters>(
    key: K,
    value: OAuthClientFilters[K],
  ) => onFiltersChange({ ...filters, [key]: value });

  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-start">
      <IGRPListToolbarSearch
        value={filters.search}
        onValueChange={(v) => set("search", v)}
        placeholder={t("toolbar.searchPlaceholder")}
      />
      <div className="flex flex-wrap items-start gap-2">
        {/* Outside a form IGRPCombobox wraps itself in a `w-full` div and
              puts `className` on the trigger, so the width goes here or the
              filter takes a whole row of its own. */}
        <div className="w-60">
          {/* The combobox trigger shows the chosen value, so it needs a name of its own. */}
          <label htmlFor="oauth-clients-application-filter" className="sr-only">
            {t("toolbar.application")}
          </label>
          <IGRPCombobox
            variant="single"
            showSearch
            options={applicationOptions}
            value={filters.application}
            onChange={(v) => set("application", typeof v === "string" ? v : "")}
            id="oauth-clients-application-filter"
            placeholder={t("toolbar.application")}
            searchText={t("toolbar.applicationSearch")}
            selectLabel={t("toolbar.applicationEmpty")}
            disabled={disabled}
          />
        </div>
        <IGRPFacetFilter
          label={t("toolbar.kind")}
          options={kindOptions.map((o) => ({
            ...o,
            count: counts.kind?.[o.value],
          }))}
          value={filters.kind}
          onValueChange={(v) => set("kind", v)}
          disabled={disabled}
        />
        <IGRPFacetFilter
          label={t("toolbar.status")}
          options={statusOptions.map((o) => ({
            ...o,
            count: counts.status?.[o.value],
          }))}
          value={filters.status}
          onValueChange={(v) => set("status", v)}
          disabled={disabled}
        />
        {isFiltered && !disabled && (
          <IGRPButton
            variant="ghost"
            showIcon
            iconName="X"
            onClick={() => onFiltersChange(EMPTY_OAUTH_CLIENT_FILTERS)}
          >
            {tc("clear")}
          </IGRPButton>
        )}
      </div>
    </div>
  );
}
