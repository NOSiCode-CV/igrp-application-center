"use client";

import { useEffect, useMemo, useState } from "react";

import {
  IGRPButton,
  IGRPCombobox,
  IGRPEmptyState,
  IGRPIcon,
  IGRPInlineError,
  IGRPInputSearch,
  IGRPLoadingState,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
} from "@igrp/igrp-framework-react-design-system";
import type { ApplicationDTO } from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { isSystemApp } from "@/features/applications/app-utils";
import {
  useAddCurrentUserFavoriteApplication,
  useCurrentUserApplications,
  useCurrentUserFavoriteApplications,
  useRemoveCurrentUserFavoriteApplication,
} from "@/features/users/use-users";

import { APP_CATALOG_SECTION_ID, excludeCurrentApp } from "../../lib/app-utils";
import { AppTable } from "./app-table";
import { AppTileCard } from "./app-tile-card";

const HEADING_ID = "app-catalog-heading";
const SEARCH_ID = "app-catalog-search";

type ViewMode = "grid" | "list";
type TypeFilter = "all" | "INTERNAL" | "EXTERNAL" | "SYSTEM";
type SortBy = "default" | "recent" | "name-asc" | "name-desc";

/** Type value → `workspace.catalog.type.*` key. */
const TYPE_OPTIONS = [
  { value: "all", key: "all" },
  { value: "INTERNAL", key: "internal" },
  { value: "EXTERNAL", key: "external" },
  { value: "SYSTEM", key: "system" },
] as const satisfies readonly { value: TypeFilter; key: string }[];

/** Sort value → `workspace.catalog.sort.*` key + icon. */
const SORT_OPTIONS = [
  { value: "default", key: "default", icon: "ArrowUpDown" },
  { value: "recent", key: "recent", icon: "Clock" },
  { value: "name-asc", key: "nameAsc", icon: "ArrowDownAZ" },
  { value: "name-desc", key: "nameDesc", icon: "ArrowUpAZ" },
] as const satisfies readonly { value: SortBy; key: string; icon: string }[];

export function AppCatalog() {
  const t = useTranslations("workspace.catalog");
  const sortOptions = useMemo(
    () =>
      SORT_OPTIONS.map(({ value, key, icon }) => ({
        value,
        icon,
        label: t(`sort.${key}`),
      })),
    [t],
  );
  const typeOptions = useMemo(
    () =>
      TYPE_OPTIONS.map(({ value, key }) => ({
        value,
        label: t(`type.${key}`),
      })),
    [t],
  );
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [search, setSearch] = useState("");
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [sortBy, setSortBy] = useState<SortBy>("default");
  const [announcement, setAnnouncement] = useState("");

  // Scoped to the catalog (not `window`): the key only works while focus is
  // inside it. Checks the event target, since menus and dialogs portal out of
  // the DOM but bubble through the React tree.
  function onKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    const target = event.target as HTMLElement;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      target.isContentEditable ||
      target.closest('[role="menu"],[role="listbox"],[role="dialog"]')
    ) {
      return;
    }
    event.preventDefault();
    document.getElementById(SEARCH_ID)?.focus();
  }

  const {
    data: allApps,
    isPending,
    isError,
    error,
    refetch,
  } = useCurrentUserApplications();
  const apps = useMemo(() => excludeCurrentApp(allApps ?? []), [allApps]);

  if (isError) console.error("[AppCatalog] query failed", error);
  const { data: favorites = [] } = useCurrentUserFavoriteApplications();
  const addFav = useAddCurrentUserFavoriteApplication();
  const removeFav = useRemoveCurrentUserFavoriteApplication();

  const favCodes = useMemo(
    () => new Set(favorites.map((f) => f.code)),
    [favorites],
  );

  const filtered = useMemo(() => {
    let list = apps;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((a) => a.name.toLowerCase().includes(q));
    }
    if (showFavoritesOnly) {
      list = list.filter((a) => favCodes.has(a.code));
    }
    if (typeFilter === "SYSTEM") {
      list = list.filter(isSystemApp);
    } else if (typeFilter !== "all") {
      list = list.filter((a) => (a.type as string) === typeFilter);
    }
    if (sortBy === "name-asc") {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "name-desc") {
      list = [...list].sort((a, b) => b.name.localeCompare(a.name));
    } else if (sortBy === "recent") {
      list = [...list].sort((a, b) => {
        const aTime = a.lastAccess ? new Date(a.lastAccess).getTime() : 0;
        const bTime = b.lastAccess ? new Date(b.lastAccess).getTime() : 0;
        return bTime - aTime;
      });
    }
    return list;
  }, [apps, search, showFavoritesOnly, typeFilter, sortBy, favCodes]);

  const isFiltering =
    search.trim() !== "" || showFavoritesOnly || typeFilter !== "all";

  useEffect(() => {
    if (!isFiltering) {
      setAnnouncement("");
      return;
    }
    const id = setTimeout(() => {
      setAnnouncement(
        filtered.length === 0
          ? t("announceNone")
          : t("announceSome", { shown: filtered.length, total: apps.length }),
      );
    }, 300);
    return () => clearTimeout(id);
  }, [isFiltering, filtered.length, apps.length, t]);

  function clearFilters() {
    setSearch("");
    setShowFavoritesOnly(false);
    setTypeFilter("all");
  }

  function handleToggle(app: ApplicationDTO, isFavorite: boolean) {
    if (isFavorite) {
      removeFav.mutate(app.code);
    } else {
      addFav.mutate({ applicationCode: app.code, app });
    }
  }

  return (
    <section
      id={APP_CATALOG_SECTION_ID}
      aria-labelledby={HEADING_ID}
      onKeyDown={onKeyDown}
    >
      <div className="mb-3 flex items-baseline gap-2">
        <h2
          id={HEADING_ID}
          className="min-w-0 truncate text-base font-semibold text-foreground"
        >
          {t("title")}
        </h2>
        {apps.length > 0 && (
          <span className="text-sm tabular-nums text-muted-foreground">
            {isFiltering
              ? t("filteredCount", {
                  shown: filtered.length,
                  total: apps.length,
                })
              : apps.length}
          </span>
        )}
      </div>

      <p aria-live="polite" role="status" className="sr-only">
        {announcement}
      </p>

      <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <IGRPInputSearch
          id={SEARCH_ID}
          value={search}
          setValueChange={setSearch}
          label={t("search")}
          placeholder={t("searchPlaceholder")}
          aria-keyshortcuts="/"
          submit={
            <kbd className="rounded border border-border px-1.5 text-xs text-muted-foreground">
              /
            </kbd>
          }
          className="w-full sm:w-80 sm:max-w-full"
        />

        <Toggle
          variant="outline"
          size="lg"
          pressed={showFavoritesOnly}
          onPressedChange={setShowFavoritesOnly}
          className="h-10 gap-1.5 px-3.5 data-[state=on]:border-warning-subtle data-[state=on]:bg-warning-subtle data-[state=on]:text-warning-subtle-foreground"
        >
          <IGRPIcon
            iconName="Star"
            size={14}
            className={showFavoritesOnly ? "fill-current" : undefined}
          />
          {t("favorites")}
        </Toggle>

        <IGRPCombobox
          name="tipo-apps"
          variant="single"
          label={t("typeLabel")}
          showSearch={false}
          options={typeOptions}
          value={typeFilter}
          className="w-44"
          onChange={(value) => {
            if (typeof value === "string" && value !== "") {
              setTypeFilter(value as TypeFilter);
            }
          }}
        />

        <IGRPCombobox
          name="ordenar-apps"
          variant="single"
          label={t("sortBy")}
          showSearch={false}
          showIcon
          options={sortOptions}
          value={sortBy}
          placeholder={t("sortPlaceholder")}
          className="w-56"
          onChange={(value) => {
            if (typeof value === "string" && value !== "") {
              setSortBy(value as SortBy);
            }
          }}
        />

        <ToggleGroup
          type="single"
          value={viewMode}
          onValueChange={(value) => value && setViewMode(value as ViewMode)}
          className="h-10 shrink-0 gap-0.5 max-md:h-12 rounded-lg border border-border bg-muted p-0.5 sm:ms-auto"
        >
          <ToggleGroupItem
            value="grid"
            aria-label={t("gridView")}
            className="size-8 max-md:size-11 rounded-md border-0 text-muted-foreground data-[state=on]:bg-background data-[state=on]:text-link data-[state=on]:shadow-sm"
          >
            <IGRPIcon iconName="LayoutGrid" size={16} />
          </ToggleGroupItem>
          <ToggleGroupItem
            value="list"
            aria-label={t("listView")}
            className="size-8 max-md:size-11 rounded-md border-0 text-muted-foreground data-[state=on]:bg-background data-[state=on]:text-link data-[state=on]:shadow-sm"
          >
            <IGRPIcon iconName="List" size={16} />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {isError ? (
        <IGRPInlineError
          title={t("errorTitle")}
          message={t("errorMessage")}
          onRetry={() => refetch()}
        />
      ) : isPending ? (
        <IGRPLoadingState label={t("loading")} variant="cards" />
      ) : apps.length === 0 ? (
        <IGRPEmptyState
          kind="no-data"
          title={t("emptyTitle")}
          description={t("emptyDescription")}
        />
      ) : showFavoritesOnly && !search.trim() && filtered.length === 0 ? (
        <IGRPEmptyState
          kind="no-data"
          title={t("noFavoritesTitle")}
          description={t("noFavoritesDescription")}
        />
      ) : filtered.length === 0 ? (
        <IGRPEmptyState
          kind="no-results"
          title={
            showFavoritesOnly
              ? t("noFavoriteMatch", { query: search.trim() })
              : t("noMatch", { query: search.trim() })
          }
          action={
            <IGRPButton variant="outline" size="sm" onClick={clearFilters}>
              {t("clearFilters")}
            </IGRPButton>
          }
        />
      ) : viewMode === "list" ? (
        <div key={viewMode}>
          <AppTable
            apps={filtered}
            favoriteCodes={favCodes}
            onToggleFavorite={handleToggle}
          />
        </div>
      ) : (
        <div
          key={viewMode}
          className="grid grid-cols-1 min-[400px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
        >
          {filtered.map((app) => (
            <AppTileCard
              key={app.code}
              app={app}
              isFavorite={favCodes.has(app.code)}
              onToggleFavorite={handleToggle}
              description={app.description ?? undefined}
            />
          ))}
        </div>
      )}
    </section>
  );
}
