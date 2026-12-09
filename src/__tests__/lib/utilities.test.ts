import { describe, expect, it } from "vitest";

import {
  entityStatus,
  extractFieldErrors,
  inviteStatus,
  toActionError,
} from "@/lib/utilities";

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

describe("field errors", () => {
  it("reads field errors from problemDetail.errors", () => {
    const err = {
      status: 400,
      problemDetail: { errors: { scopes: "must not be empty" } },
    };
    expect(extractFieldErrors(err)).toEqual({ scopes: "must not be empty" });
    expect(toActionError(err).fieldErrors).toEqual({
      scopes: "must not be empty",
    });
  });

  it("omits fieldErrors when there are none", () => {
    expect(toActionError({ status: 500 })).not.toHaveProperty("fieldErrors");
  });

  it("keeps the full error text and exposes the title as fieldSummary", () => {
    const err = {
      status: 400,
      problemDetail: {
        title: "Validation failed",
        detail: "scopes: must not be empty",
        errors: { scopes: "must not be empty" },
      },
    };
    const r = toActionError(err);
    expect(r.error).toBe("scopes: must not be empty");
    expect(r.fieldSummary).toBe("Validation failed");
  });
});
