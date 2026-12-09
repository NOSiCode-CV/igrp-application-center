import { beforeEach, describe, expect, it, vi } from "vitest";

const upload = vi.hoisted(() => vi.fn());

vi.mock("@/actions/access-client", () => ({
  getClientAccess: vi.fn(async () => ({
    files: { uploadPublicFile: upload },
  })),
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

import { uploadPublicFile } from "@/actions/file";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe("uploadPublicFile", () => {
  beforeEach(() => upload.mockReset().mockResolvedValue({ data: "url" }));

  it("envia um PNG real com o tipo lido nos bytes", async () => {
    const file = new File([PNG], "logo.png", { type: "image/png" });
    expect(await uploadPublicFile(file, { folder: "branding" })).toEqual({
      success: true,
      data: "url",
    });
    expect(upload).toHaveBeenCalledWith(
      file,
      { folder: "branding" },
      "image/png",
    );
  });

  it("recusa um SVG disfarçado de PNG sem o enviar", async () => {
    const svg = new File(["<svg><script>alert(1)</script></svg>"], "logo.png", {
      type: "image/png",
    });
    const result = await uploadPublicFile(svg, { folder: "branding" });
    expect(result).toMatchObject({
      success: false,
      status: 422,
      error: "notImage",
    });
    expect(upload).not.toHaveBeenCalled();
  });

  it("recusa SVG declarado", async () => {
    const svg = new File(["<svg/>"], "logo.svg", { type: "image/svg+xml" });
    expect(await uploadPublicFile(svg, { folder: "branding" })).toMatchObject({
      success: false,
    });
    expect(upload).not.toHaveBeenCalled();
  });
});
