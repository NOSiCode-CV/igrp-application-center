"use client";

import {
  IGRPPageHeader,
  IGRPTabs,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { PAGE_HEADER_PROPS } from "@/lib/page-header";

import {
  type AuditTab,
  isAuditTab,
  withRange,
  withTab,
} from "../lib/report-query";
import { useReportQuery } from "../use-audit";
import { AccessReportTab } from "./access-report-tab";
import { ReportDateRange } from "./report-date-range";
import { SettingsReportTab } from "./settings-report-tab";

const REPORTS: AuditTab[] = ["access", "settings"];

export function AuditScreen() {
  const t = useTranslations("audit");
  const [query, setQuery] = useReportQuery();
  const period = (
    <ReportDateRange
      range={query.range}
      onChange={(range) => setQuery(withRange(query, range))}
    />
  );

  return (
    <div className="flex flex-col gap-6">
      <IGRPPageHeader
        {...PAGE_HEADER_PROPS}
        title={t("header.title")}
        description={t("header.description")}
        showBackButton
        urlBackButton="/settings"
      />

      <IGRPTabs
        aria-label={t("reports.label")}
        value={query.tab}
        onValueChange={(tab) => {
          if (isAuditTab(tab)) setQuery(withTab(query, tab));
        }}
        // One period for every report: it survives tab switches; the
        // filters under it don't.
        items={REPORTS.map((value) => ({
          value,
          label: t(`reports.${value}.title`),
          content:
            query.tab !== value ? null : value === "access" ? (
              <AccessReportTab
                query={query}
                onQueryChange={setQuery}
                period={period}
              />
            ) : (
              <SettingsReportTab
                query={query}
                onQueryChange={setQuery}
                period={period}
              />
            ),
        }))}
      />
    </div>
  );
}
