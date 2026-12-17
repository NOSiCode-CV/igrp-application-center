import { beforeEach, describe, expect, it, vi } from "vitest";

const access = vi.hoisted(() => ({ getClientAccess: vi.fn() }));
vi.mock("@/actions/access-client", () => access);

import { callApi } from "@/actions/call-api";

describe("callApi", () => {
  beforeEach(() => {
    access.getClientAccess.mockReset().mockResolvedValue({ id: "client" });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("returns the call's data", async () => {
    expect(await callApi("x", async () => ({ data: 42 }))).toEqual({
      success: true,
      data: 42,
    });
  });

  it("turns an SDK error into a failure with its status", async () => {
    const result = await callApi("x", async () => {
      throw { status: 409, message: "duplicate" };
    });
    expect(result).toMatchObject({ success: false, status: 409 });
  });

  it("lets the session redirect through, so Next can follow it", async () => {
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/login;307;",
    });
    access.getClientAccess.mockRejectedValue(redirect);
    const call = vi.fn();
    await expect(callApi("x", call)).rejects.toBe(redirect);
    expect(call).not.toHaveBeenCalled();
  });

  // Under bypass getClientAccess hands back the preview fake: callApi uses it
  // like any client, with no refusal of its own.
  it("uses the client getClientAccess gives under preview mode", async () => {
    vi.stubEnv("IGRP_PREVIEW_MODE", "true");
    try {
      const fake = { users: { getUsers: vi.fn(async () => ({ data: [1] })) } };
      access.getClientAccess.mockResolvedValue(fake);
      const result = await callApi("x", (client) => client.users.getUsers());
      expect(result).toEqual({ success: true, data: [1] });
      expect(fake.users.getUsers).toHaveBeenCalled();
      expect(console.error).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
