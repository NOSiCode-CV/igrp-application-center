import { describe, expect, it } from "vitest";

import {
  imageUploadProblem,
  MAX_IMAGE_UPLOAD_BYTES,
  readImageType,
} from "@/features/files/upload-rules";

describe("imageUploadProblem", () => {
  it("aceita imagens e ICO sem tipo", () => {
    expect(
      imageUploadProblem(new File(["x"], "a.png", { type: "image/png" })),
    ).toBeNull();
    expect(imageUploadProblem(new File(["x"], "favicon.ico"))).toBeNull();
  });

  it("recusa o que não é imagem", () => {
    expect(
      imageUploadProblem(new File(["x"], "a.html", { type: "text/html" })),
    ).toBe("notImage");
    expect(imageUploadProblem(new Blob(["x"]))).toBe("notImage");
  });

  it("recusa acima do limite", () => {
    const big = new File(
      [new Uint8Array(MAX_IMAGE_UPLOAD_BYTES + 1)],
      "a.png",
      {
        type: "image/png",
      },
    );
    expect(imageUploadProblem(big)).toBe("tooLarge");
  });
});

describe("SVG e conteúdo falso", () => {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';

  it("recusa SVG pelo tipo declarado", () => {
    expect(
      imageUploadProblem(new File([svg], "a.svg", { type: "image/svg+xml" })),
    ).toBe("notImage");
  });

  it("lê o formato real nos primeiros bytes", async () => {
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
    ]);
    expect(await readImageType(new Blob([png]))).toBe("image/png");
    expect(
      await readImageType(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])])),
    ).toBe("image/jpeg");
    expect(await readImageType(new Blob(["GIF89a......"]))).toBe("image/gif");
    expect(await readImageType(new Blob(["RIFF\0\0\0\0WEBP"]))).toBe(
      "image/webp",
    );
    expect(
      await readImageType(new Blob([new Uint8Array([0, 0, 1, 0, 1, 0])])),
    ).toBe("image/x-icon");
  });

  it("recusa um SVG ou HTML com o nome e o tipo de um PNG", async () => {
    expect(
      await readImageType(new File([svg], "a.png", { type: "image/png" })),
    ).toBeNull();
    expect(await readImageType(new Blob(["<html>"]))).toBeNull();
  });
});
