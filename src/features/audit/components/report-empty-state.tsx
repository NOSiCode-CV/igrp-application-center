"use client";

import {
  IGRPButton,
  IGRPEmptyState,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

/* A filtered empty page is usually a near-miss on an exact-match filter, not
   missing data (guide §9.8) — so the filtered variant says so and offers the
   way out. */
export function ReportEmptyState({
  filtered,
  onClearFilters,
}: {
  filtered: boolean;
  onClearFilters: () => void;
}) {
  const t = useTranslations("audit");
  return (
    <IGRPEmptyState
      kind={filtered ? "no-results" : "no-data"}
      title={filtered ? t("empty.filteredTitle") : t("empty.title")}
      description={
        filtered ? t("empty.filteredDescription") : t("empty.description")
      }
      action={
        filtered ? (
          <IGRPButton variant="outline" onClick={onClearFilters}>
            {t("filters.clear")}
          </IGRPButton>
        ) : undefined
      }
    />
  );
}
