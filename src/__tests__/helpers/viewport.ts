import { afterEach, beforeEach, vi } from "vitest";

/**
 * Lists with `mobile="cards"` render cards under `sm`. The jsdom stub answers
 * every media query with false (a phone), so a test that reads the table asks
 * for a wide screen here.
 */
export function useWideViewport(wide = true) {
  beforeEach(() => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          // Only width queries answer: a wide screen meets min-width and fails
          // max-width. Anything else (pointer: coarse, reduced motion) is false.
          matches: /min-width/.test(query)
            ? wide
            : /max-width/.test(query)
              ? !wide
              : false,
          media: query,
          onchange: null,
          addListener: () => {},
          removeListener: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        }) as MediaQueryList,
    );
  });
  // Nested calls (a narrow describe inside a wide file) both restore; the second is a no-op.
  afterEach(() => {
    const media = window.matchMedia as unknown as { mockRestore?: () => void };
    media.mockRestore?.();
  });
}
