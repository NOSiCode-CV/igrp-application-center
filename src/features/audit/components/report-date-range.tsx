"use client";

import { useEffect, useMemo, useState } from "react";

import { useIGRPFormat } from "@igrp/framework-next/i18n/client";
import {
  IGRPCombobox,
  IGRPDatePickerRange,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import {
  isRangePreset,
  localDateToYmd,
  todayYmd,
  ymdToLocalDate,
} from "../lib/platform-time";
import type { DateRangeSelection } from "../lib/report-query";

/** The zone the platform default (`IGRP_TIME_ZONE`) names "Cabo Verde time". */
const CAPE_VERDE_TIME_ZONE = "Atlantic/Cape_Verde";

/* Dates are required by every Report (guide §3), so there is no "all time".
   The picker's `confirm` footer keeps picking days a draft: nothing is fetched
   until "Aplicar período", so choosing a range doesn't fire one search per
   click. A range calendar cannot produce from > to, so the inverted-range 400
   (§9.3) is unreachable from here. */
export function ReportDateRange({
  range,
  onChange,
}: {
  range: DateRangeSelection;
  onChange: (range: DateRangeSelection) => void;
}) {
  const t = useTranslations("audit.period");
  const { timeZone } = useIGRPFormat();
  const presetOptions = useMemo(
    () => [
      { label: t("last24h"), value: "24h" },
      { label: t("last7d"), value: "7d" },
      { label: t("last30d"), value: "30d" },
      { label: t("custom"), value: "custom" },
    ],
    [t],
  );
  /* "Personalizado" chosen but not yet applied: the URL still holds the old
     preset until "Aplicar período". Cleared once the URL catches up. */
  const [pendingCustom, setPendingCustom] = useState(false);

  useEffect(() => {
    if (range.preset === "custom") setPendingCustom(false);
  }, [range.preset]);

  const isCustom = range.preset === "custom" || pendingCustom;

  const handlePreset = (value: string | string[]) => {
    if (value === "custom") {
      if (range.preset !== "custom") setPendingCustom(true);
    } else if (isRangePreset(value)) {
      setPendingCustom(false);
      onChange({ preset: value });
    }
    // "" (the current option picked again) keeps the current range.
  };

  const apply = (next: { from?: Date; to?: Date } | undefined) => {
    if (!next?.from) return;
    onChange({
      preset: "custom",
      from: localDateToYmd(next.from),
      to: localDateToYmd(next.to ?? next.from),
    });
  };

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end">
      {/* IGRPCombobox wraps itself in a `w-full` div and puts `className` on
          the trigger, so the width goes here or it fills the row and pushes
          the date button and time zone to the far edge. */}
      <div className="w-full md:w-72 md:shrink-0">
        <IGRPCombobox
          id="report-range"
          showSearch={false}
          label={t("label")}
          variant="single"
          options={presetOptions}
          value={isCustom ? "custom" : range.preset}
          selectLabel={t("noResults")}
          onChange={handlePreset}
        />
      </div>
      {isCustom && (
        <div className="w-full md:w-72 md:shrink-0">
          <IGRPDatePickerRange
            id="report-dates"
            confirm
            numberOfMonths={2}
            placeholder={t("pickDates")}
            disabledDays={{
              after: ymdToLocalDate(todayYmd(new Date(), timeZone)),
            }}
            date={
              range.preset === "custom"
                ? {
                    from: ymdToLocalDate(range.from),
                    to: ymdToLocalDate(range.to),
                  }
                : undefined
            }
            onDateChange={apply}
          />
        </div>
      )}
      <p className="text-xs text-muted-foreground md:pb-2">
        {timeZone === CAPE_VERDE_TIME_ZONE ? t("capeVerdeTime") : timeZone}
      </p>
    </div>
  );
}
