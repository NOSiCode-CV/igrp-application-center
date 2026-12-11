import type { ApplicationDTO } from "@igrp/platform-access-management-client-ts";
import { afterEach, describe, expect, it, vi } from "vitest";

const image = vi.fn((_props: { src: string }) => null);
vi.mock("next/image", () => ({
  default: (props: { src: string }) => image(props),
}));

import { screen } from "@testing-library/react";

import { renderWithIntl } from "../helpers/intl";

const app = (picture?: string) =>
  ({
    code: "ALPHA",
    name: "Alpha",
    status: "ACTIVE",
    picture,
  }) as unknown as ApplicationDTO;

async function renderCard(
  minioUrl: string,
  picture?: string,
  url?: string,
  type?: string,
) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_IGRP_MINIO_URL", minioUrl);
  const { ApplicationCard } = await import(
    "@/features/applications/components/app-card"
  );
  renderWithIntl(
    <ApplicationCard app={{ ...app(picture), url, type } as ApplicationDTO} />,
  );
}

afterEach(() => {
  vi.unstubAllEnvs();
  image.mockClear();
});

describe("ApplicationCard links", () => {
  it("card title links to the detail, and the open link keeps a name", async () => {
    await renderCard("", undefined, "https://alpha.example/app");

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("href", "/settings/applications/ALPHA");
    expect(links[0]).toHaveTextContent("Alpha");
    expect(links[1]).toHaveAttribute("href", "https://alpha.example/app");
    expect(links[1]).toHaveAccessibleName(/Alpha/);
  });

  it("card title links to the detail for a system application too", async () => {
    await renderCard("", undefined, undefined, "SYSTEM");
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/settings/applications/ALPHA");
  });

  it("long names keep a tooltip", async () => {
    await renderCard("");
    expect(screen.getByText("Alpha")).toHaveAttribute("title", "Alpha");
    expect(screen.getByText("ALPHA")).toHaveAttribute("title", "ALPHA");
  });

  it.each([
    ["INTERNAL", "Interna"],
    ["EXTERNAL", "Externa"],
    ["SYSTEM", "Sistema"],
  ])("type labels are feminine: %s", async (type, label) => {
    await renderCard("", undefined, undefined, type);
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});

describe("ApplicationCard picture", () => {
  it("shows the initial, not a crash, when no MinIO base is configured", async () => {
    await renderCard("", "public/ALPHA/logo.png");
    expect(screen.getByText("A")).toBeInTheDocument();
    expect(image).not.toHaveBeenCalled();
  });

  it("keeps the bucket path of the MinIO base", async () => {
    await renderCard("https://minio.example/igrp", "public/ALPHA/logo.png");
    expect(image).toHaveBeenCalledWith(
      expect.objectContaining({
        src: "https://minio.example/igrp/public/ALPHA/logo.png",
      }),
    );
  });
});
