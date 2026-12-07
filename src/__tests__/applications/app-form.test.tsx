import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/features/applications/use-applications", () => ({
  useCreateApplication: () => ({ mutateAsync: vi.fn() }),
  useUpdateApplication: () => ({ mutateAsync: vi.fn() }),
}));

import { ApplicationForm } from "@/features/applications/components/app-form";

describe("ApplicationForm description", () => {
  it("shows the counter and stops at 255 characters", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ApplicationForm onSuccess={() => {}} />
      </QueryClientProvider>,
    );
    const field = screen.getByLabelText(/^Descrição/);
    // DS counter: linked to the field and flagged at the limit.
    const counter = document.getElementById("description-counter");
    expect(counter).toHaveTextContent(/0\s*\/.*255/);
    await userEvent.click(field);
    await userEvent.paste("x".repeat(300));
    expect(field).toHaveValue("x".repeat(255));
    expect(counter).toHaveTextContent(/255\s*\/.*255/);
    expect(field).toHaveAttribute(
      "aria-describedby",
      expect.stringContaining("description-counter"),
    );
    expect(counter).toHaveAttribute("data-level", "limit");
  });
});
