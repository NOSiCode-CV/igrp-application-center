import { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { Form } from "@igrp/igrp-framework-react-design-system";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { createBrandingSchema } from "@/features/branding/branding-schemas";
import { LogoField } from "@/features/branding/components/logo-field";
import { toFormValues } from "@/features/branding/lib/branding-mapper";

import { renderWithIntl as render } from "../../helpers/intl";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // biome-ignore lint/performance/noImgElement: test stub for next/image
    <img src={src} alt={alt} />
  ),
}));

const sizeRead = vi.hoisted(() => ({
  resolve: (_: { width: number; height: number } | null) => {},
}));
vi.mock("@/features/branding/lib/image-size", () => ({
  readImageSize: () =>
    new Promise((r) => {
      sizeRead.resolve = r;
    }),
}));

const URL_A = "https://minio.example/igrp/public/branding/u/mark.png";

function Harness() {
  const values = toFormValues({
    version: 1,
    tokens: {},
    logos: { header: { light: URL_A } },
  });
  const form = useForm({ defaultValues: values });
  return (
    <Form {...form}>
      <LogoField slot="header" />
      <output data-testid="light">
        {String(form.watch("logos.header.light"))}
      </output>
      <output data-testid="dirty">{String(form.formState.isDirty)}</output>
      <button type="button" onClick={() => form.reset()}>
        reset
      </button>
    </Form>
  );
}

// jsdom has no object URLs.
beforeAll(() => {
  URL.createObjectURL = vi.fn(() => "blob:pick");
  URL.revokeObjectURL = vi.fn();
});

function WideHarness() {
  const form = useForm({
    defaultValues: toFormValues({
      version: 1,
      tokens: {},
      logos: { wide: { light: URL_A, width: 10, height: 20 } },
    }),
  });
  return (
    <Form {...form}>
      <LogoField slot="wide" />
      <output data-testid="light">
        {String(form.watch("logos.wide.light"))}
      </output>
      <output data-testid="size">{`${form.watch("logos.wide.width")}x${form.watch("logos.wide.height")}`}</output>
      <output data-testid="dirty">{String(form.formState.isDirty)}</output>
      <button type="button" onClick={() => form.reset()}>
        reset
      </button>
    </Form>
  );
}

describe("LogoField", () => {
  it("keeps the saved URL on mount", () => {
    render(<Harness />);
    expect(screen.getByTestId("light")).toHaveTextContent(URL_A);
    expect(screen.getByTestId("dirty")).toHaveTextContent("false");
    expect(screen.getByAltText("Imagem atual")).toHaveAttribute("src", URL_A);
  });

  it("drops a pick when the form resets (Descartar, Repor, after save)", async () => {
    const { container } = render(<Harness />);
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const pick = new File(["x"], "new.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [pick] } });
    await waitFor(() =>
      expect(screen.getByTestId("light")).toHaveTextContent("[object File]"),
    );

    fireEvent.click(screen.getByText("reset"));
    await waitFor(() =>
      expect(screen.getByTestId("light")).toHaveTextContent(URL_A),
    );
    expect(screen.getByTestId("dirty")).toHaveTextContent("false");
  });

  it("lists the pick, then returns to the saved image when it is removed", async () => {
    const { container } = render(<Harness />);
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(["x"], "new.png", { type: "image/png" })] },
    });
    await waitFor(() =>
      expect(screen.getByTestId("light")).toHaveTextContent("[object File]"),
    );
    expect(screen.getByText("new.png")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remover new.png" }));
    await waitFor(() =>
      expect(screen.getByTestId("light")).toHaveTextContent(URL_A),
    );
    expect(screen.getByTestId("dirty")).toHaveTextContent("false");
  });

  it("no longer lists the picked file after a form reset", async () => {
    const { container } = render(<Harness />);
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(["x"], "new.png", { type: "image/png" })] },
    });
    await waitFor(() =>
      expect(screen.getByText("new.png")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByText("reset"));
    await waitFor(() =>
      expect(screen.queryByText("new.png")).not.toBeInTheDocument(),
    );
  });

  it("removes the saved image on request", () => {
    render(<Harness />);
    fireEvent.click(screen.getAllByRole("button", { name: "Remover" })[0]);
    expect(screen.getByTestId("light")).toHaveTextContent("");
    expect(screen.getByTestId("dirty")).toHaveTextContent("true");
  });

  it("ignores a wide size read that finishes after a reset", async () => {
    const { container } = render(<WideHarness />);
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(["x"], "w.png", { type: "image/png" })] },
    });
    await waitFor(() =>
      expect(screen.getByTestId("light")).toHaveTextContent("[object File]"),
    );
    fireEvent.click(screen.getByText("reset"));
    await waitFor(() =>
      expect(screen.getByTestId("light")).toHaveTextContent(URL_A),
    );
    sizeRead.resolve({ width: 99, height: 88 });
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.getByTestId("size")).toHaveTextContent("10x20");
    expect(screen.getByTestId("dirty")).toHaveTextContent("false");
  });

  it("reads width and height of a wide light pick", async () => {
    const { container } = render(<WideHarness />);
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(["x"], "w.png", { type: "image/png" })] },
    });
    await waitFor(() =>
      expect(screen.getByTestId("light")).toHaveTextContent("[object File]"),
    );
    sizeRead.resolve({ width: 99, height: 88 });
    await waitFor(() =>
      expect(screen.getByTestId("size")).toHaveTextContent("99x88"),
    );
  });

  it("saves a light logo without a dark one", async () => {
    const { container } = render(<RuleHarness />);
    await pickIn(container, 0);
    fireEvent.click(screen.getByText("submit"));
    await waitFor(() =>
      expect(screen.getByTestId("submitted")).toHaveTextContent("true"),
    );
    expect(screen.queryByText("errors.darkWithoutLight")).toBeNull();
  });

  it("keeps the dark-without-light rule and shows it on the field", async () => {
    const { container } = render(<RuleHarness />);
    await pickIn(container, 1);
    fireEvent.click(screen.getByText("submit"));
    expect(
      await screen.findByText("errors.darkWithoutLight"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("submitted")).toHaveTextContent("false");
    // shouldFocusError reaches the dropzone of the light field (the first one).
    const dropzone =
      container.querySelectorAll<HTMLElement>("[role=button]")[0];
    await waitFor(() => expect(dropzone).toHaveFocus());
  });
});

// react-dropzone reads the pick asynchronously: wait until the file is listed.
async function pickIn(container: HTMLElement, index: number) {
  const input = container.querySelectorAll('input[type="file"]')[index];
  fireEvent.change(input, {
    target: { files: [new File(["x"], "p.png", { type: "image/png" })] },
  });
  await screen.findByText("p.png");
}

function RuleHarness() {
  const form = useForm({
    defaultValues: toFormValues(null),
    resolver: zodResolver(createBrandingSchema((k) => k)) as never,
  });
  const [ok, setOk] = useState(false);
  return (
    <Form {...form}>
      <LogoField slot="header" />
      <button
        type="button"
        onClick={form.handleSubmit(
          () => setOk(true),
          () => setOk(false),
        )}
      >
        submit
      </button>
      <output data-testid="submitted">{String(ok)}</output>
    </Form>
  );
}
