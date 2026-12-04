import type { IGRPBrandingMode } from "@igrp/framework-next-types";
import { igrpCheckEntityAccent } from "@igrp/framework-next-ui";
import {
  detectFormat,
  formatToHex,
} from "@igrp/igrp-framework-react-design-system";

import { editableTokens } from "../catalog";
import { BRANDING_DEFAULTS } from "../token-defaults";
import { isEditorColor, normalizeColor } from "./color-normalize";

type Tokens = Record<IGRPBrandingMode, Record<string, string>>;
export type BrandingContrastIssue = {
  mode: IGRPBrandingMode;
  name: string;
  kind: "accent" | "pair";
};

const MODES: IGRPBrandingMode[] = ["light", "dark"];
const ACCENTS = ["--primary", "--link"];
const STATUS = ["primary", "success", "warning", "info", "destructive"];

/** Background / text pairs of the app tier. `--favorite` and the scrollbar have none. */
export const BRANDING_CONTRAST_PAIRS: {
  background: string;
  foreground: string;
}[] = [
  ...STATUS.map((s) => ({
    background: `--${s}-subtle`,
    foreground: `--${s}-subtle-foreground`,
  })),
  ...[1, 2, 3, 4, 5].map((n) => ({
    background: `--app-tile-${n}`,
    foreground: `--app-tile-${n}-foreground`,
  })),
];

/** The draft value if set, else the Default. */
export function effectiveColor(
  mode: IGRPBrandingMode,
  name: string,
  draft: Record<string, string>,
): string {
  return draft[name]?.trim() || BRANDING_DEFAULTS[mode][name] || "";
}

/** The text token of the pair whose background is `name`. */
export function pairForeground(name: string): string | undefined {
  return BRANDING_CONTRAST_PAIRS.find((p) => p.background === name)?.foreground;
}

// shortcut: local copy because the DS exports igrpContrastRatio from a "use client" module; switch back when it moves to a server-safe module.
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio of two `#rrggbb` colours. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Names, lab() and lch() are editor colours the DS cannot parse; measure their OKLCH form.
const measurable = (v: string) => normalizeColor(v) ?? v;

const toHex = (v: string) => {
  v = measurable(v);
  const format = detectFormat(v);
  return format ? formatToHex(v, format) : null;
};

export function brandingContrastIssues(
  tokens: Tokens,
): BrandingContrastIssue[] {
  const issues: BrandingContrastIssue[] = [];
  for (const mode of MODES) {
    const draft = tokens[mode];
    const editable = editableTokens(mode);
    // An empty accent uses the DS Default and is never an error.
    for (const name of ACCENTS) {
      const value = draft[name]?.trim();
      // An invalid colour is already reported as invalidColor.
      if (!editable.includes(name) || !value || !isEditorColor(value)) continue;
      if (
        !igrpCheckEntityAccent(
          mode,
          name,
          measurable(effectiveColor(mode, name, draft)),
        )
      ) {
        issues.push({ mode, name, kind: "accent" });
      }
    }
    for (const { background, foreground } of BRANDING_CONTRAST_PAIRS) {
      const bg = toHex(effectiveColor(mode, background, draft));
      const fg = toHex(effectiveColor(mode, foreground, draft));
      if (!bg || !fg) continue;
      if (contrastRatio(bg, fg) < 3) {
        issues.push({ mode, name: background, kind: "pair" });
      }
    }
  }
  return issues;
}
