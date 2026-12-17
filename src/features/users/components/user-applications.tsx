"use client";

import { useMemo, useState } from "react";

import {
  IGRPEmptyState,
  IGRPInlineError,
  IGRPInputSearch,
  IGRPLoadingState,
} from "@igrp/igrp-framework-react-design-system";
import type {
  ApplicationDTO,
  IGRPUserDTO,
} from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { ApplicationCard } from "@/features/applications/components/app-card";

import { useCurrentUserApplications, useUserApplications } from "../use-users";

export default function UserApplications({ user }: { user?: IGRPUserDTO }) {
  const t = useTranslations("users.applications");
  const [search, setSearch] = useState("");

  const myAppsQuery = useCurrentUserApplications({ enabled: !user });
  const userAppsQuery = useUserApplications(user?.id ?? "", {
    enabled: !!user?.id,
  });
  const { data: currentUserApps, isLoading: isLoadingMyApps } = myAppsQuery;
  const { data: userApps, isLoading } = userAppsQuery;
  const activeQuery = user ? userAppsQuery : myAppsQuery;

  const apps = user ? userApps : currentUserApps;
  const loading = isLoadingMyApps || isLoading;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return apps ?? [];
    return (apps ?? []).filter((app) =>
      [app.name, app.code, app.description]
        .filter((field): field is string => Boolean(field))
        .some((field) => field.toLowerCase().includes(query)),
    );
  }, [apps, search]);

  return (
    <div className="flex flex-col gap-4">
      <IGRPInputSearch
        aria-label={t("searchLabel")}
        placeholder={t("searchPlaceholder")}
        className="w-full max-w-sm"
        value={search}
        setValueChange={setSearch}
        submit={false}
        disabled={loading}
      />

      {loading ? (
        <IGRPLoadingState label={t("loading")} showLabel />
      ) : activeQuery.isError ? (
        <IGRPInlineError
          message={t("loadError")}
          onRetry={() => activeQuery.refetch()}
        />
      ) : filtered.length === 0 ? (
        <IGRPEmptyState
          kind={search.trim() ? "no-results" : "no-data"}
          title={search.trim() ? t("noResults") : t("empty")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((app: ApplicationDTO) => (
            <ApplicationCard key={app.id} app={app} />
          ))}
        </div>
      )}
    </div>
  );
}
