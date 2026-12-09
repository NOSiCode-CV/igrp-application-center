import { afterEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/csp-report/route";

const post = (body: string, length = String(body.length)) =>
  POST(
    new Request("http://x/api/csp-report", {
      method: "POST",
      body,
      headers: { "content-length": length },
    }),
  );

const report = (blocked: string) =>
  JSON.stringify({
    "csp-report": {
      "document-uri": "https://app/x",
      "effective-directive": "script-src",
      "blocked-uri": blocked,
    },
  });

describe("POST /api/csp-report", () => {
  afterEach(() => vi.restoreAllMocks());

  it("refuses a body with no size or over 8 KB with 413, before reading it", async () => {
    expect((await post("{}", "0")).status).toBe(413);
    expect((await post("x".repeat(9000))).status).toBe(413);
  });

  it("refuses a body longer than its content-length says", async () => {
    expect((await post("x".repeat(9000), "100")).status).toBe(413);
  });

  it("answers 400 to a body that is not a CSP report", async () => {
    expect((await post('{"hello":1}')).status).toBe(400);
    expect((await post("not json")).status).toBe(400);
  });

  it("logs a valid report on one line and answers 204", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const response = await post(
      report("https://evil/x.js\n[csp-report] forged"),
    );
    expect(response.status).toBe(204);
    expect(warn).toHaveBeenCalledTimes(1);
    const line = String(warn.mock.calls[0][1]);
    expect(line).not.toContain("\n");
    expect(JSON.parse(line)).toMatchObject({ directive: "script-src" });
  });
});
