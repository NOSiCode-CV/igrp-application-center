import { describe, expect, it } from "vitest";

import { scanContent } from "./check-ui-rules.mjs";

describe("scanContent", () => {
  it("flags space-x/space-y as strict", () => {
    const v = scanContent('<div className="space-y-4">');
    expect(v).toHaveLength(1);
    expect(v[0]).toMatchObject({
      ruleId: "no-space-xy",
      level: "strict",
      line: 1,
    });
  });

  it("does not flag flex gap utilities", () => {
    expect(scanContent('<div className="flex flex-col gap-4">')).toHaveLength(
      0,
    );
  });

  it("flags equal w-N h-N pairs as advisory", () => {
    const v = scanContent('<Avatar className="w-10 h-10" />');
    expect(v).toHaveLength(1);
    expect(v[0]).toMatchObject({ ruleId: "use-size", level: "advisory" });
  });

  it("ignores non-equal w/h pairs", () => {
    expect(scanContent('<div className="w-full h-2" />')).toHaveLength(0);
  });

  it("ignores size-N", () => {
    expect(scanContent('<Avatar className="size-10" />')).toHaveLength(0);
  });

  it("flags raw color literals as strict", () => {
    const v = scanContent('<div className="bg-emerald-600" />');
    expect(v).toHaveLength(1);
    expect(v[0]).toMatchObject({ ruleId: "no-raw-color", level: "strict" });
  });

  it("flags raw colors inside variant selectors", () => {
    const v = scanContent('className="data-[state=checked]:bg-emerald-500"');
    expect(v.some((x) => x.ruleId === "no-raw-color")).toBe(true);
  });

  it("does not flag semantic tokens", () => {
    expect(
      scanContent('<div className="bg-primary text-muted-foreground" />'),
    ).toHaveLength(0);
  });

  it("flags animate-pulse as strict", () => {
    const v = scanContent('<div className="animate-pulse" />');
    expect(v[0]).toMatchObject({ ruleId: "no-animate-pulse", level: "strict" });
  });

  it("flags dark: color overrides as strict", () => {
    const v = scanContent('<h2 className="text-slate-900 dark:text-white" />');
    expect(v.some((x) => x.ruleId === "no-dark-color")).toBe(true);
  });

  it("exempts vendored shadcn primitives from no-dark-color only", () => {
    const line = '<div className="bg-destructive/10 dark:bg-destructive/20" />';
    expect(scanContent(line, "src/components/ui/button.tsx")).toHaveLength(0);
    // Windows paths reach the scanner back-slashed.
    expect(
      scanContent(line, String.raw`src\components\ui\button.tsx`),
    ).toHaveLength(0);
    // The exemption is scoped to that one rule and that one directory.
    expect(
      scanContent(
        '<div className="space-y-4" />',
        "src/components/ui/card.tsx",
      ),
    ).toHaveLength(1);
    expect(scanContent(line, "src/features/users/thing.tsx")).toHaveLength(1);
  });

  it("flags <hr> as strict", () => {
    const v = scanContent("<hr />");
    expect(v[0]).toMatchObject({ ruleId: "use-separator", level: "strict" });
  });

  it("flags border-t divider but not border-t-2", () => {
    expect(scanContent('<div className="border-t" />')).toHaveLength(1);
    expect(scanContent('<div className="border-t-2" />')).toHaveLength(0);
  });

  it("reports correct 1-based line numbers", () => {
    const v = scanContent('line1\nline2\n<div className="space-y-2" />');
    expect(v[0].line).toBe(3);
  });

  it("flags a direct sonner import", () => {
    const v = scanContent('import { toast } from "sonner";');
    expect(v[0]).toMatchObject({ ruleId: "no-sonner-import", level: "strict" });
  });

  it("flags duration on an error toast, also across lines", () => {
    const one = scanContent(
      'igrpToast({ type: "error", title, duration: 4000 });',
    );
    expect(one[0]).toMatchObject({ ruleId: "no-error-toast-duration" });
    const multi = scanContent(
      'igrpToast({\n  type: "error",\n  title,\n  duration: 4000,\n});',
    );
    expect(multi[0]).toMatchObject({
      ruleId: "no-error-toast-duration",
      line: 2,
    });
  });

  it("flags an error toast with duration across ICU braces or duration first", () => {
    expect(
      scanContent(
        'igrpToast({ type: "error", title: t("x", { name }), duration: 4000 });',
      )[0],
    ).toMatchObject({ ruleId: "no-error-toast-duration" });
    expect(
      scanContent('igrpToast({ duration: 4000, type: "error", title });')[0],
    ).toMatchObject({ ruleId: "no-error-toast-duration" });
    expect(
      scanContent(
        'igrpToast({ title: t("x", { name }), duration: 4000, type: "error" });',
      ),
    ).toHaveLength(1);
    // success toast with nested braces and duration, then an error without it
    expect(
      scanContent(
        'igrpToast({ type: "success", title: t("x", { name }), duration: 4000 });\nigrpToast({ type: "error", title });',
      ),
    ).toHaveLength(0);
  });

  it("flags a status-* class but not unrelated status words", () => {
    const v = scanContent('<Badge className="status-active">');
    expect(v[0]).toMatchObject({ ruleId: "no-status-class", level: "strict" });
    expect(scanContent('id: "users.status-change"')).toHaveLength(0);
  });

  it("does not flag duration on a success toast or an error without it", () => {
    expect(
      scanContent('igrpToast({ type: "success", title, duration: 4000 });'),
    ).toHaveLength(0);
    expect(
      scanContent('igrpToast({ type: "error", id: "a.b", title });'),
    ).toHaveLength(0);
    expect(
      scanContent(
        'igrpToast({ type: "error", title });\nigrpToast({ type: "success", duration: 1 });',
      ),
    ).toHaveLength(0);
  });

  it("flags a hand-made search input, also across lines, but not IGRPInputSearch", () => {
    expect(scanContent('<Input type="search" />')[0]).toMatchObject({
      ruleId: "no-hand-made-search",
      level: "strict",
    });
    expect(scanContent('<InputGroupInput type="search" />')).toHaveLength(1);
    expect(scanContent('<input className="x" type="search" />')).toHaveLength(
      1,
    );
    expect(scanContent('<input type="text" />')).toHaveLength(0);
    const multi = scanContent(
      '<InputGroupInput\n  ref={r}\n  type="search"\n/>',
    );
    expect(multi[0]).toMatchObject({ ruleId: "no-hand-made-search", line: 1 });
    expect(scanContent('<IGRPInputSearch label="x" />')).toHaveLength(0);
    // `=>` holds a `>` that must not end the tag early.
    expect(
      scanContent('<Input onChange={(e) => x(e)} type="search" />'),
    ).toHaveLength(1);
    expect(scanContent('<Input type={"search"} />')).toHaveLength(1);
    expect(scanContent('<Input type = "search" />')).toHaveLength(1);
    expect(
      scanContent('<Input onChange={(e) => x(e)} type="text" />'),
    ).toHaveLength(0);
  });
});
