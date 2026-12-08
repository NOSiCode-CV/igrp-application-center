import { describe, expect, it } from "vitest";

import { entityStatus, inviteStatus } from "@/lib/utilities";

describe("entityStatus", () => {
  it("maps each known status to its IGRPStatus tone", () => {
    expect(entityStatus("ACTIVE")).toBe("active");
    expect(entityStatus("INACTIVE")).toBe("inactive");
    expect(entityStatus("DELETED")).toBe("deleted");
    expect(entityStatus("TEMPORARY")).toBe("pending");
  });

  it("trims whitespace", () => {
    expect(entityStatus("  ACTIVE  ")).toBe("active");
  });

  it("falls back to inactive for empty, null and unknown values", () => {
    expect(entityStatus("")).toBe("inactive");
    expect(entityStatus(null)).toBe("inactive");
    expect(entityStatus(undefined)).toBe("inactive");
    expect(entityStatus("X")).toBe("inactive");
  });
});

describe("inviteStatus", () => {
  it("maps rejected and canceled invitations to deleted", () => {
    expect(inviteStatus("REJECTED")).toBe("deleted");
    expect(inviteStatus("CANCELED")).toBe("deleted");
  });

  it("treats pending and unknown invitations as pending", () => {
    expect(inviteStatus("PENDING")).toBe("pending");
    expect(inviteStatus("X")).toBe("pending");
  });

  it("falls back to inactive for an empty status", () => {
    expect(inviteStatus("")).toBe("inactive");
    expect(inviteStatus(null)).toBe("inactive");
  });
});
