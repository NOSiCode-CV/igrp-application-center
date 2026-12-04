import type { IGRPBranding } from "@igrp/framework-next-types";
import { describe, expect, it } from "vitest";

import { appBrandingCss } from "@/features/branding/lib/app-branding-css";

const brand = (
  light: Record<string, string>,
  dark: Record<string, string> = {},
) => ({ tokens: { light, dark } }) as unknown as IGRPBranding;

describe("appBrandingCss", () => {
  it("emits app-tier Tokens under the design-system selectors", () => {
    expect(
      appBrandingCss(
        brand(
          { "--scrollbar-thumb": "#111111", "--favorite": "#ff0000" },
          { "--favorite": "#00ff00" },
        ),
      ),
    ).toBe(
      "html:root:not(.dark){--favorite:#ff0000;--scrollbar-thumb:#111111;}html:root.dark{--favorite:#00ff00;}",
    );
  });

  it("leaves the accent to the design system", () => {
    expect(
      appBrandingCss(
        brand({ "--primary": "#ff0000", "--favorite": "#ff0000" }),
      ),
    ).not.toContain("--primary:");
  });

  it("never emits a value that is not an editor colour", () => {
    const css = appBrandingCss(
      brand({
        "--favorite": "red;}</style><script>",
        "--scrollbar-thumb": "#111",
      }),
    );
    expect(css).not.toContain("script");
    expect(css).not.toContain("--favorite");
    expect(css).toContain("--scrollbar-thumb:#111;");
  });

  it("returns an empty string without a Brand", () => {
    expect(appBrandingCss(null)).toBe("");
  });
});
