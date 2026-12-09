import { createElement } from "react";

import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { useIsWide } from "@/features/departments/use-is-wide";

const Probe = () => createElement("span", null, String(useIsWide()));
const original = window.matchMedia;
afterEach(() => {
  window.matchMedia = original;
});

describe("useIsWide", () => {
  it("is false on the server snapshot", () => {
    expect(renderToString(createElement(Probe))).toContain("false");
  });

  it("follows a change of the (min-width: 1024px) query", () => {
    let matches = false;
    const listeners = new Set<() => void>();
    window.matchMedia = ((query: string) => ({
      get matches() {
        return matches;
      },
      media: query,
      addEventListener: (_: string, l: () => void) => listeners.add(l),
      removeEventListener: (_: string, l: () => void) => listeners.delete(l),
    })) as never;
    const { result } = renderHook(() => useIsWide());
    expect(result.current).toBe(false);
    act(() => {
      matches = true;
      for (const l of listeners) l();
    });
    expect(result.current).toBe(true);
  });
});
