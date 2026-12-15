import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { UserMetadataPanel } from "@/features/users/components/user-metadata-panel";

import { IntlWrapper } from "../../helpers/intl";

vi.mock("@igrp/igrp-framework-react-design-system", async () => ({
  ...(await vi.importActual<object>(
    "@igrp/igrp-framework-react-design-system",
  )),
  IGRPButton: ({
    children,
    onClick,
    disabled,
    "aria-label": ariaLabel,
  }: {
    children?: React.ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    "aria-label"?: string;
  }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  ),
  Input: ({
    placeholder,
    value,
    onChange,
  }: {
    placeholder?: string;
    value?: string;
    onChange?: React.ChangeEventHandler<HTMLInputElement>;
  }) => <input placeholder={placeholder} value={value} onChange={onChange} />,
  Label: ({
    children,
    className,
  }: {
    children?: React.ReactNode;
    className?: string;
  }) => <span className={className}>{children}</span>,
  useIGRPToast: () => ({ igrpToast: vi.fn() }),
}));

const mockMetadata = {
  data: { userId: "1", metadata: { dept: "TI" } },
  isLoading: false,
};

vi.mock("@/features/users/use-users", () => ({
  useUserMetadata: vi.fn(() => mockMetadata),
  useUpdateUserMetadata: vi.fn(() => ({
    mutateAsync: vi.fn().mockResolvedValue({ success: true }),
    isPending: false,
  })),
}));

function wrapper({ children }: { children: React.ReactNode }) {
  const queryClient = new QueryClient();
  return (
    <QueryClientProvider client={queryClient}>
      <IntlWrapper>{children}</IntlWrapper>
    </QueryClientProvider>
  );
}

describe("UserMetadataPanel", () => {
  it("renders existing metadata key-value pairs", () => {
    render(<UserMetadataPanel userId="1" />, { wrapper });
    expect(screen.getByDisplayValue("dept")).toBeInTheDocument();
    expect(screen.getByDisplayValue("TI")).toBeInTheDocument();
  });

  it("adds a new empty row when '+ Add field' is clicked", async () => {
    render(<UserMetadataPanel userId="1" />, { wrapper });
    const addButton = screen.getByRole("button", { name: /adicionar campo/i });
    await userEvent.click(addButton);
    const keyInputs = screen.getAllByPlaceholderText("chave");
    expect(keyInputs).toHaveLength(2);
  });

  it("removes a row when the delete button is clicked", async () => {
    render(<UserMetadataPanel userId="1" />, { wrapper });
    const deleteButtons = screen.getAllByRole("button", { name: /remover/i });
    await userEvent.click(deleteButtons[0]);
    expect(screen.queryByDisplayValue("dept")).not.toBeInTheDocument();
  });

  it("calls updateUserMetadata with current rows on save", async () => {
    const mutateAsync = vi.fn().mockResolvedValue({ success: true });
    const { useUpdateUserMetadata } = await import(
      "@/features/users/use-users"
    );
    vi.mocked(useUpdateUserMetadata).mockReturnValue({
      mutateAsync,
      isPending: false,
    } as unknown as ReturnType<typeof useUpdateUserMetadata>);

    render(<UserMetadataPanel userId="1" />, { wrapper });
    await userEvent.click(screen.getByRole("button", { name: /guardar/i }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({
        id: "1",
        metadata: { dept: "TI" },
      });
    });
  });
});

// Data loss guard: a «Guardar» on an editor that never loaded would save {}.
describe("UserMetadataPanel before the metadata loads", () => {
  it.each([
    [
      "while loading",
      { data: undefined, isPending: true, isError: false, refetch: vi.fn() },
    ],
    [
      "on error",
      { data: undefined, isPending: false, isError: true, refetch: vi.fn() },
    ],
  ])("offers no save %s", async (_, state) => {
    const { useUserMetadata } = await import("@/features/users/use-users");
    vi.mocked(useUserMetadata).mockReturnValue(
      state as unknown as ReturnType<typeof useUserMetadata>,
    );
    try {
      render(<UserMetadataPanel userId="1" />, { wrapper });
      expect(screen.queryByRole("button", { name: /guardar/i })).toBeNull();
      expect(screen.queryByPlaceholderText("chave")).toBeNull();
      if (state.isError) {
        expect(screen.getByRole("alert")).toHaveTextContent(
          "Não foi possível carregar os metadados.",
        );
        await userEvent.click(
          screen.getByRole("button", { name: "Tentar novamente" }),
        );
        expect(state.refetch).toHaveBeenCalled();
      } else {
        expect(screen.getByRole("status")).toBeInTheDocument();
      }
    } finally {
      vi.mocked(useUserMetadata).mockReturnValue(
        mockMetadata as unknown as ReturnType<typeof useUserMetadata>,
      );
    }
  });
});
