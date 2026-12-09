import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SensitiveValueDisclosure } from "@/components/sensitive-value-disclosure";

import { renderWithIntl } from "../helpers/intl";

describe("shared components in English", () => {
  it("renders SensitiveValueDisclosure in English", async () => {
    renderWithIntl(
      <SensitiveValueDisclosure
        label="Client secret"
        value="s3cret"
        onConfirmedChange={vi.fn()}
      />,
      { locale: "en" },
    );
    await userEvent.click(screen.getByRole("button", { name: "Show" }));
    expect(screen.getByRole("button", { name: "Hide" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", {
        name: "I saved the secret in a safe place",
      }),
    ).toBeInTheDocument();
  });
});
