import { igrpContrastRatio as contrastRatio } from "@igrp/igrp-framework-react-design-system";
import { describe, expect, it } from "vitest";

import { brandingContrastIssues } from "@/features/branding/lib/branding-contrast";

describe("brandingContrastIssues", () => {
  it("passes the Defaults", () => {
    expect(brandingContrastIssues({ light: {}, dark: {} })).toEqual([]);
  });

  it("blocks an accent the design system would not apply", () => {
    expect(
      brandingContrastIssues({ light: { "--primary": "#ffff00" }, dark: {} }),
    ).toEqual([{ mode: "light", name: "--primary", kind: "accent" }]);
  });

  it("measures a pair against the Default of the empty side", () => {
    // Default --app-tile-1 is a pale tint; a near-white text is under 3:1.
    expect(
      brandingContrastIssues({
        light: { "--app-tile-1-foreground": "#ffffff" },
        dark: {},
      }),
    ).toEqual([{ mode: "light", name: "--app-tile-1", kind: "pair" }]);
  });

  it("only warns between 3:1 and 4.5:1", () => {
    // #777777 on white is about 4.48:1.
    expect(
      brandingContrastIssues({
        light: {
          "--app-tile-1": "#ffffff",
          "--app-tile-1-foreground": "#777777",
        },
        dark: {},
      }),
    ).toEqual([]);
  });
});

describe("colours the design system cannot parse", () => {
  const pair = (bg: string, fg: string) =>
    brandingContrastIssues({
      light: { "--app-tile-1": bg, "--app-tile-1-foreground": fg },
      dark: {},
    });

  it("measures a named colour and an oklab() value as a pair", () => {
    expect(pair("darkred", "maroon")).toEqual([
      { mode: "light", name: "--app-tile-1", kind: "pair" },
    ]);
    expect(pair("oklab(0.3 0.05 0.05)", "#4a200b")).toHaveLength(1);
    expect(pair("darkred", "#ffffff")).toEqual([]);
  });

  it("measures a named accent instead of calling it a failure", () => {
    // darkred is 9.5:1 on Papel and 10:1 on white; yellow is 1:1 on both.
    const accent = (v: string) =>
      brandingContrastIssues({ light: { "--primary": v }, dark: {} });
    expect(accent("darkred")).toEqual([]);
    expect(accent("yellow")).toEqual([
      { mode: "light", name: "--primary", kind: "accent" },
    ]);
  });
});

describe("contrastRatio", () => {
  it("pins the WCAG formula", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBe(1);
  });

  it("counts a pair just under 3:1 as a failure", () => {
    // #959595 on white is about 2.99:1, #949494 about 3.03:1.
    const pair = (fg: string) =>
      brandingContrastIssues({
        light: { "--app-tile-1": "#ffffff", "--app-tile-1-foreground": fg },
        dark: {},
      });
    expect(contrastRatio("#ffffff", "#959595")).toBeLessThan(3);
    expect(pair("#959595")).toHaveLength(1);
    expect(pair("#949494")).toEqual([]);
  });
});
