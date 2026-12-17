import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ user: vi.fn(), fileUrl: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@igrp/framework-next/actions", () => ({
  fetchCurrentUserAction: mocks.user,
}));
vi.mock("@/actions/file", () => ({ getFileUrl: mocks.fileUrl }));

import { getLayoutUser } from "@/lib/config/get-layout-user";

const user = { id: 1, name: "Ana", picture: "/public/users/1/avatar/a.png" };

beforeEach(() => vi.clearAllMocks());

describe("getLayoutUser (V3-03)", () => {
  it("hands the header a URL, not the storage path", async () => {
    mocks.user.mockResolvedValue({ ok: true, data: user });
    mocks.fileUrl.mockResolvedValue({
      success: true,
      data: { url: "https://files.example/a.png?sig=1" },
    });
    await expect(getLayoutUser()).resolves.toMatchObject({
      name: "Ana",
      picture: "https://files.example/a.png?sig=1",
    });
    expect(mocks.fileUrl).toHaveBeenCalledWith("/public/users/1/avatar/a.png");
  });

  it("drops the picture when the URL cannot be resolved, so the initials show", async () => {
    mocks.user.mockResolvedValue({ ok: true, data: user });
    mocks.fileUrl.mockResolvedValue({ success: false, error: "404" });
    const result = await getLayoutUser();
    expect(result?.picture).toBeUndefined();
  });

  it("asks for no file when the user has no picture", async () => {
    mocks.user.mockResolvedValue({
      ok: true,
      data: { ...user, picture: null },
    });
    await getLayoutUser();
    expect(mocks.fileUrl).not.toHaveBeenCalled();
  });

  it("fails loudly when the user cannot be loaded", async () => {
    mocks.user.mockResolvedValue({ ok: false, error: "Falha" });
    await expect(getLayoutUser()).rejects.toThrow("Falha");
  });
});
