import { renderHook } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";

import { applyFieldErrors } from "@/lib/form-errors";

describe("applyFieldErrors", () => {
  it("renames applicationId and ignores unknown fields", () => {
    const { result } = renderHook(() =>
      useForm({ defaultValues: { applicationCode: "", clientId: "" } }),
    );
    const form = result.current;
    const ok = applyFieldErrors(
      form,
      { applicationId: "x", nope: "y" },
      { applicationId: "applicationCode" },
    );
    expect(ok).toBe(true);
    expect(form.getFieldState("applicationCode").error?.message).toBe("x");
    expect(form.getFieldState("nope" as never).error).toBeUndefined();
  });
});
