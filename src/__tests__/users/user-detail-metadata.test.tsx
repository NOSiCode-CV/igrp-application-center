import { beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.hoisted(() => vi.fn());
vi.mock("@/actions/user", () => ({ getUser }));
vi.mock("@igrp/framework-next", () => ({ igrpAssertAuthorize: vi.fn() }));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => () => "Utilizadores",
}));
vi.mock("@/features/users/components/user-detail-view", () => ({
  UserDetailView: () => null,
}));
vi.mock("@/providers/query-client.server", () => ({ getQueryClient: vi.fn() }));

import { generateMetadata } from "@/app/(igrp)/(home)/settings/users/[id]/page";

const params = Promise.resolve({ id: "u1" });

describe("user detail generateMetadata", () => {
  beforeEach(() => getUser.mockReset());

  it("titles the page with the user's name", async () => {
    getUser.mockResolvedValue({ success: true, data: { name: "Ana Lopes" } });
    expect(await generateMetadata({ params })).toEqual({ title: "Ana Lopes" });
  });

  it("falls back to the users title on error", async () => {
    getUser.mockResolvedValue({ success: false, status: 500, error: "x" });
    expect(await generateMetadata({ params })).toEqual({
      title: "Utilizadores",
    });
  });
});
