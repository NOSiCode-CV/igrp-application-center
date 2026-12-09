import { describe, expect, it } from "vitest";

import pt from "@/i18n/messages/pt.json";

const flat = (o: unknown, p = ""): [string, string][] =>
  typeof o === "string"
    ? [[p, o]]
    : Object.entries(o as object).flatMap(([k, v]) =>
        flat(v, p ? `${p}.${k}` : k),
      );

// Proper names and acronyms allowed to follow a capitalised word.
const ALLOWED = new Set<string>(["DEPT_FINANCAS"]);
const TITLE_CASE =
  /\b[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][a-záàâãéêíóôõúç]+ [A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][a-záàâãéêíóôõúç]+/;

describe("departments copy", () => {
  it("uses no English acronym for an empty description", () => {
    const bad = flat(pt).filter(
      ([k, v]) => k.endsWith("noDescription") && v === "N/A",
    );
    expect(bad).toEqual([]);
  });

  it("ends the empty table without an exclamation", () => {
    expect(pt.common.dataTable.empty).toBe("Sem resultados.");
  });

  it("has no Title Case in departments", () => {
    const bad = flat(pt.departments).filter(([, v]) => {
      const m = v.match(TITLE_CASE);
      return m && !ALLOWED.has(m[0]);
    });
    expect(bad).toEqual([]);
  });
});
