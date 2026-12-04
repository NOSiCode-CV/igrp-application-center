import type { IGRPBrandingMode } from "@igrp/framework-next-types";
import { IGRP_BRANDING_CORE_TOKENS } from "@igrp/framework-next-ui";

import type pt from "@/i18n/messages/pt.json";

import { APP_BRANDING_TOKENS, type AppTokenGroup } from "./app-tokens";

export type BrandingGroupKey = "brand" | AppTokenGroup;
export type BrandingTokenLabelKey = keyof (typeof pt)["branding"]["tokens"];
export type CatalogToken = { name: string; labelKey: BrandingTokenLabelKey };
export type CatalogGroup = { key: BrandingGroupKey; tokens: CatalogToken[] };

/* Display order: brand first (open by default), app-tier groups next to the
   core group they extend. */
const GROUP_ORDER: BrandingGroupKey[] = [
  "brand",
  "subtle",
  "tiles",
  "appOther",
];

/** `--app-tile-1-foreground` → `appTile1Foreground` (messages use camelCase keys). */
export function labelKeyOf(name: string): string {
  return name
    .slice(2)
    .replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
}

const ALL = [...IGRP_BRANDING_CORE_TOKENS, ...APP_BRANDING_TOKENS];

// The catalog test proves every labelKey exists in the messages.
export const BRANDING_GROUPS: CatalogGroup[] = GROUP_ORDER.map((key) => ({
  key,
  tokens: ALL.filter((t) => t.group === key).map((t) => ({
    name: t.name,
    labelKey: labelKeyOf(t.name) as BrandingTokenLabelKey,
  })),
}));

export const BRANDING_TOKEN_NAMES = ALL.map((t) => t.name);

/** Tokens the editor shows in a Mode: `--link` is dark-only (the DS light accent has no link). */
export function editableTokens(mode: IGRPBrandingMode): string[] {
  return mode === "light"
    ? BRANDING_TOKEN_NAMES.filter((n) => n !== "--link")
    : BRANDING_TOKEN_NAMES;
}

export const isEditableToken = (mode: IGRPBrandingMode, name: string) =>
  editableTokens(mode).includes(name);
