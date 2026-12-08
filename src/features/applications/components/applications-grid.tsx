"use client";

import { useDeferredValue, useMemo } from "react";

import {
  IGRPButton,
  IGRPEmptyState,
} from "@igrp/igrp-framework-react-design-system";
import type { ApplicationDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { ApplicationCard } from "./app-card";

export function filterApplications(
  apps: ApplicationDTO[],
  searchTerm: string,
  statusFilter: string[],
): ApplicationDTO[] {
  const needle = searchTerm.toLowerCase();
  return apps.filter((app) => {
    const matchesSearch =
      !needle ||
      app.name?.toLowerCase().includes(needle) ||
      app.description?.toLowerCase().includes(needle) ||
      app.code?.toLowerCase().includes(needle);
    const matchesStatus =
      statusFilter.length === 0 || statusFilter.includes(app.status);
    return matchesSearch && matchesStatus;
  });
}

interface ApplicationsGridProps {
  applications: ApplicationDTO[];
  searchTerm: string;
  statusFilter: string[];
  onEdit: (app: ApplicationDTO) => void;
  emptyState: React.ReactNode;
  onClearFilters?: () => void;
}

export function ApplicationsGrid({
  applications,
  searchTerm,
  statusFilter,
  onEdit,
  emptyState,
  onClearFilters,
}: ApplicationsGridProps) {
  const t = useTranslations("applications.grid");
  const tc = useTranslations("common.actions");
  const deferredSearch = useDeferredValue(searchTerm);
  const filtered = useMemo(
    () => filterApplications(applications, deferredSearch, statusFilter),
    [applications, deferredSearch, statusFilter],
  );

  const hasFilters =
    deferredSearch.trim().length > 0 || statusFilter.length > 0;

  if (applications.length === 0) return <>{emptyState}</>;

  /* The count and the results share one wrapper so the live region is in the
     DOM before a filter changes — a region mounted at the same moment as its
     text is not announced. It is also the only thing that tells a keyboard or
     screen-reader user that typing in the search box did anything. */
  return (
    <div className="flex flex-col gap-3">
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {/* "1 aplicação" / "4 aplicações": ICU plurals keep the agreement. */}
        {filtered.length === applications.length
          ? t("count", { total: applications.length })
          : t("countFiltered", {
              shown: filtered.length,
              total: applications.length,
            })}
      </p>

      {filtered.length === 0 ? (
        <IGRPEmptyState
          kind="no-results"
          title={t("noMatchTitle")}
          description={t("noMatchDescription")}
          action={
            hasFilters && onClearFilters ? (
              <IGRPButton
                variant="outline"
                showIcon
                iconName="X"
                onClick={onClearFilters}
              >
                {tc("clearFilters")}
              </IGRPButton>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((app) => (
            <ApplicationCard key={app.id} app={app} onEdit={onEdit} />
          ))}
        </div>
      )}
    </div>
  );
}
