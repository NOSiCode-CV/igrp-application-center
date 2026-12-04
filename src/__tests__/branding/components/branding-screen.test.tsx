import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BRANDING_GROUPS } from "@/features/branding/catalog";
import { BrandingScreen } from "@/features/branding/components/branding-screen";
import pt from "@/i18n/messages/pt.json";

import { renderWithIntl as render } from "../../helpers/intl";

const mocks = vi.hoisted(() => ({
  query: {
    isPending: false,
    isError: false,
    error: null,
    data: null as unknown,
  },
  mutation: { mutateAsync: vi.fn(), isPending: false },
  refresh: vi.fn(),
}));
vi.mock("@/features/branding/use-branding", () => ({
  useBrandingConfig: () => mocks.query,
  useSaveBranding: () => mocks.mutation,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => {
    // biome-ignore lint/performance/noImgElement: test stub for next/image
    return <img src={src} alt={alt} />;
  },
}));

const SAVED_PRIMARY = "oklch(0.45 0.18 250)";
const SAVED_MARK = "https://minio.example/igrp/public/branding/u/mark.png";
// Module scope: a new object per render would loop the form reset.
const saved = {
  version: 1,
  tokens: { light: { "--primary": SAVED_PRIMARY }, dark: {} },
  logos: { header: { light: SAVED_MARK } },
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.query.data = null;
  mocks.mutation.mutateAsync.mockResolvedValue(undefined);
});

const PRIMARY = /^Primária \(/;
/** The DS value field commits its draft on blur. */
const typeColor = (label: RegExp, value: string) => {
  const input = screen.getByLabelText(label);
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
};

const preview = () =>
  screen.getByRole("region", { name: pt.branding.preview.title });

describe("BrandingScreen", () => {
  it("renders every group from both catalogs", () => {
    render(<BrandingScreen />);
    for (const group of BRANDING_GROUPS) {
      expect(
        screen.getByText(pt.branding.groups[group.key]),
      ).toBeInTheDocument();
    }
  });

  it("switches only the preview panel to dark", () => {
    render(<BrandingScreen />);
    expect(preview()).not.toHaveClass("dark");
    fireEvent.click(
      screen.getByRole("switch", { name: pt.branding.modes.label }),
    );
    expect(preview()).toHaveClass("dark");
    expect(document.documentElement).not.toHaveClass("dark");
    expect(document.documentElement.getAttribute("style") ?? "").not.toContain(
      "--primary",
    );
  });

  it("previews a draft colour on the panel", () => {
    render(<BrandingScreen />);
    typeColor(PRIMARY, "#ff0000");
    expect(preview().style.getPropertyValue("--primary")).toMatch(/^oklch\(/);
  });

  it("blocks save on an invalid colour and shows the error", async () => {
    render(<BrandingScreen />);
    typeColor(PRIMARY, "color-mix(in oklch, red, blue)");
    fireEvent.click(
      screen.getByRole("button", { name: pt.branding.actions.save }),
    );
    expect(
      await screen.findByText(pt.branding.errors.invalidColor),
    ).toBeInTheDocument();
    expect(mocks.mutation.mutateAsync).not.toHaveBeenCalled();
  });

  it("switches to the Mode that holds the error", async () => {
    render(<BrandingScreen />);
    fireEvent.click(
      screen.getByRole("switch", { name: pt.branding.modes.label }),
    );
    typeColor(PRIMARY, "transparent");
    fireEvent.click(
      screen.getByRole("switch", { name: pt.branding.modes.label }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: pt.branding.actions.save }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("switch", { name: pt.branding.modes.label }),
      ).toHaveAttribute("aria-checked", "true"),
    );
    expect(mocks.mutation.mutateAsync).not.toHaveBeenCalled();
  });

  it("shows the contrast of a pair on its background field", () => {
    render(<BrandingScreen />);
    fireEvent.click(screen.getByText(pt.branding.groups.tiles));
    const field = screen.getByLabelText(
      new RegExp(`^${pt.branding.tokens.appTile1} [(]`),
    );
    expect(
      document.getElementById(
        `${field.getAttribute("aria-describedby")?.split(" ").pop()}`,
      ),
    ).toHaveTextContent(":1");
  });

  it("saves valid edits and refreshes the page", async () => {
    render(<BrandingScreen />);
    typeColor(PRIMARY, "#990000");
    fireEvent.click(
      screen.getByRole("button", { name: pt.branding.actions.save }),
    );
    await waitFor(() =>
      expect(mocks.mutation.mutateAsync).toHaveBeenCalledTimes(1),
    );
    expect(
      mocks.mutation.mutateAsync.mock.calls[0][0].tokens.light["--primary"],
    ).toMatch(/^oklch\(/);
    await waitFor(() => expect(mocks.refresh).toHaveBeenCalled());
  });

  it("focuses the field that holds an invalid colour after Guardar", async () => {
    render(<BrandingScreen />);
    typeColor(PRIMARY, "color-mix(in oklch, red, blue)");
    fireEvent.click(
      screen.getByRole("button", { name: pt.branding.actions.save }),
    );
    await waitFor(() => expect(screen.getByLabelText(PRIMARY)).toHaveFocus());
  });

  it("returns focus to the input after clearing a colour", async () => {
    render(<BrandingScreen />);
    typeColor(PRIMARY, "oklch(0.5 0.2 30)");
    fireEvent.click(
      screen.getByRole("button", {
        name: pt.branding.actions.clear.replace("{token}", "Primária"),
      }),
    );
    await waitFor(() => expect(screen.getByLabelText(PRIMARY)).toHaveFocus());
  });

  it("Repor predefinições clears every value but saves nothing until Guardar", async () => {
    // An empty Brand shows the Default; that is what Repor must return to.
    const first = render(<BrandingScreen />);
    const defaultShown = (screen.getByLabelText(PRIMARY) as HTMLInputElement)
      .value;
    first.unmount();
    mocks.query.data = saved;
    render(<BrandingScreen />);

    fireEvent.click(
      screen.getByRole("button", { name: pt.branding.actions.reset }),
    );
    expect(screen.getByLabelText(PRIMARY)).toHaveValue(defaultShown);
    expect(mocks.mutation.mutateAsync).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", { name: pt.branding.actions.save }),
    );
    await waitFor(() =>
      expect(mocks.mutation.mutateAsync).toHaveBeenCalledTimes(1),
    );
    const values = mocks.mutation.mutateAsync.mock.calls[0][0];
    expect(values.tokens.light["--primary"]).toBe("");
    // Logos go back to their Default (none) too — spec §2.
    expect(values.logos.header.light).toBe("");
  });

  // The DS bar labels its onCancel button «Cancelar» (DS wins over the board's «Descartar»).
  const CANCEL = { name: "Cancelar" };
  const DIRTY = "Alterações por guardar";

  it("Cancelar returns unsaved edits to the saved Brand", () => {
    mocks.query.data = saved;
    render(<BrandingScreen />);
    // The DS colour field shows a stored colour through a hex round trip.
    const savedShown = (screen.getByLabelText(PRIMARY) as HTMLInputElement)
      .value;
    typeColor(PRIMARY, "#ff0000");
    expect(screen.getByLabelText(PRIMARY)).not.toHaveValue(savedShown);
    expect(screen.getByRole("status")).toHaveTextContent(DIRTY);
    fireEvent.click(screen.getByRole("button", CANCEL));
    expect(screen.getByLabelText(PRIMARY)).toHaveValue(savedShown);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("does nothing when Guardar is pressed on a clean form", async () => {
    render(<BrandingScreen />);
    expect(screen.queryByText(DIRTY)).not.toBeInTheDocument();
    // Async act flushes the submit handler (async validation) before the negative checks.
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: pt.branding.actions.save }),
      );
    });
    expect(mocks.mutation.mutateAsync).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
    expect(screen.queryByText(pt.branding.saved)).not.toBeInTheDocument();
  });

  it("lists the tokens that no longer apply", () => {
    mocks.query.data = {
      version: 1,
      tokens: {
        light: { "--ring": "oklch(0.5 0.1 250)", "--primary": "#ffff00" },
        dark: { "--chart-1": "oklch(0.5 0.1 250)" },
      },
      logos: {},
    };
    render(<BrandingScreen />);
    expect(screen.getByText(pt.branding.legacy.title)).toBeInTheDocument();
    expect(
      screen.getByText(/--primary, --ring, --chart-1/),
    ).toBeInTheDocument();
  });

  it("cleans a legacy Brand on Guardar even when nothing was edited", async () => {
    mocks.query.data = {
      version: 1,
      tokens: {
        light: { "--ring": "oklch(0.5 0.1 250)", "--primary": SAVED_PRIMARY },
        dark: { "--chart-1": "oklch(0.5 0.1 250)" },
      },
      logos: {},
    };
    render(<BrandingScreen />);
    fireEvent.click(
      screen.getByRole("button", { name: pt.branding.actions.save }),
    );
    await waitFor(() =>
      expect(mocks.mutation.mutateAsync).toHaveBeenCalledTimes(1),
    );
    const { tokens } = mocks.mutation.mutateAsync.mock.calls[0][0];
    expect(tokens.light).not.toHaveProperty("--ring");
    expect(tokens.dark).not.toHaveProperty("--chart-1");
  });

  it("still blocks Guardar on a clean form when a stored accent fails contrast", async () => {
    mocks.query.data = {
      version: 1,
      tokens: { light: { "--primary": "#ffff00" }, dark: {} },
      logos: {},
    };
    render(<BrandingScreen />);
    // The notice lists the failing accent, so the clean-form guard lets Guardar through to validation.
    expect(screen.getByText(pt.branding.legacy.title)).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: pt.branding.actions.save }),
      );
    });
    expect(
      await screen.findByText(pt.branding.errors.accentContrast),
    ).toBeInTheDocument();
    expect(mocks.mutation.mutateAsync).not.toHaveBeenCalled();
  });

  it("shows no notice when every stored token applies", () => {
    mocks.query.data = saved;
    render(<BrandingScreen />);
    expect(
      screen.queryByText(pt.branding.legacy.title),
    ).not.toBeInTheDocument();
  });

  it("drops the tokens that no longer apply on save", async () => {
    mocks.query.data = {
      version: 1,
      tokens: {
        light: { "--ring": "oklch(0.5 0.1 250)", "--primary": SAVED_PRIMARY },
        dark: { "--chart-1": "oklch(0.5 0.1 250)" },
      },
      logos: {},
    };
    render(<BrandingScreen />);
    typeColor(PRIMARY, "#990000");
    fireEvent.click(
      screen.getByRole("button", { name: pt.branding.actions.save }),
    );
    await waitFor(() =>
      expect(mocks.mutation.mutateAsync).toHaveBeenCalledTimes(1),
    );
    const { tokens } = mocks.mutation.mutateAsync.mock.calls[0][0];
    expect(tokens.light).not.toHaveProperty("--ring");
    expect(tokens.dark).not.toHaveProperty("--chart-1");
  });
});
