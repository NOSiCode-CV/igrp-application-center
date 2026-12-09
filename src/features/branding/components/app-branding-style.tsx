import type { IGRPBranding } from "@igrp/framework-next-types";

import { appBrandingCss } from "../lib/app-branding-css";

/** Server-safe on purpose: no hooks, no directive (like the design system's `IGRPBrandingStyle`). */
export function AppBrandingStyle({
  branding,
}: {
  branding: IGRPBranding | null;
}) {
  const css = appBrandingCss(branding);
  if (!css) return null;
  return <style data-app-branding="">{css}</style>;
}
