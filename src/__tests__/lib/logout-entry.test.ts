import { describe, expect, it } from "vitest";

import { classifyLogoutEntry } from "@/lib/logout-entry";

describe("classifyLogoutEntry", () => {
  it.each([
    ["same-origin", { "sec-fetch-site": "same-origin" }, "auto"],
    [
      "same-host referer",
      { host: "app.test", referer: "https://app.test/x" },
      "auto",
    ],
    [
      "referer matching x-forwarded-host",
      {
        host: "internal:3000",
        "x-forwarded-host": "app.test",
        referer: "https://app.test/x",
      },
      "auto",
    ],
    ["site none", { "sec-fetch-site": "none" }, "auto-if-session-dead"],
    ["no header, no referer", {}, "auto-if-session-dead"],
    ["cross-site", { "sec-fetch-site": "cross-site" }, "confirm"],
    ["same-site", { "sec-fetch-site": "same-site" }, "confirm"],
    [
      "other-host referer",
      { host: "app.test", referer: "https://evil.test/x" },
      "confirm",
    ],
    ["invalid referer", { host: "app.test", referer: "not a url" }, "confirm"],
  ])("%s -> %s", (_name, headers, expected) => {
    expect(classifyLogoutEntry(new Headers(headers))).toBe(expected);
  });
});
