import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useErrorMessage } from "@/i18n/server-error";
import { AppError } from "@/lib/errors";

import { IntlWrapper } from "../helpers/intl";

const generic = "Ocorreu um erro. Tente novamente.";

function display(error: unknown) {
  const { result } = renderHook(() => useErrorMessage(), {
    wrapper: ({ children }) => <IntlWrapper>{children}</IntlWrapper>,
  });
  return result.current(error);
}

afterEach(() => vi.unstubAllEnvs());

describe("useErrorMessage public-only rule", () => {
  it("a plain Error shows the generic text", () => {
    for (const env of ["development", "production"]) {
      vi.stubEnv("NODE_ENV", env);
      expect(display(new Error("timeZone is not defined"))).toBe(generic);
    }
  });

  it("an AppError keeps its public message", () => {
    expect(
      display(
        new AppError({ internalMessage: "x", publicMessage: "Perfil em uso" }),
      ),
    ).toBe("Perfil em uso");
  });

  it("a ProblemDetail shows its detail", () => {
    const problem = Object.assign(new Error("Request failed"), {
      problemDetail: {
        detail: "Código já existe",
      },
    });
    expect(display(problem)).toBe("Código já existe");
  });
});
