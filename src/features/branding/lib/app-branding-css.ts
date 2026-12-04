import type { IGRPBranding } from "@igrp/framework-next-types";

import { APP_BRANDING_TOKENS } from "../app-tokens";
import { isEditorColor } from "./color-normalize";

const APP_TOKEN_NAMES = new Set(APP_BRANDING_TOKENS.map((t) => t.name));

function block(
  selector: string,
  map: Record<string, string> | undefined,
): string {
  if (!map) return "";
  // Trust boundary: only catalogue names and values that pass isEditorColor reach the CSS.
  const declarations = Object.keys(map)
    .filter((name) => APP_TOKEN_NAMES.has(name) && isEditorColor(map[name]))
    .sort()
    .map((name) => `${name}:${map[name].trim()};`);
  return declarations.length ? `${selector}{${declarations.join("")}}` : "";
}

/**
 * CSS for the app-tier Tokens the design system no longer emits. Same selectors as
 * `igrpBrandingToCss` (specificity (0,2,1)) so the Brand wins over `app-center.css`.
 */
export function appBrandingCss(branding: IGRPBranding | null): string {
  if (!branding) return "";
  return (
    block("html:root:not(.dark)", branding.tokens.light) +
    block("html:root.dark", branding.tokens.dark)
  );
}
