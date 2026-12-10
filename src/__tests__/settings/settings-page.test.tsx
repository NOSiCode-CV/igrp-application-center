import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ granted: new Set<string>() }));

vi.mock("@igrp/framework-next", () => ({
  igrpAuthorize: async (name: string) => mocks.granted.has(name),
}));
vi.mock("next-intl/server", async () => {
  const pt = (await import("@/i18n/messages/pt.json")).default;
  return {
    getTranslations: async (ns: string) => (key: string) =>
      [...ns.split("."), ...key.split(".")].reduce(
        (o: unknown, k) => (o as Record<string, unknown>)?.[k],
        pt,
      ) as string,
  };
});

import SettingsPage, {
  generateMetadata,
} from "@/app/(igrp)/(home)/settings/page";

const CUSTOMIZATION = "/settings/customization";
const renderPage = async () => render(await SettingsPage());
const cardHrefs = () =>
  screen.queryAllByRole("link").map((a) => a.getAttribute("href"));

beforeEach(() => {
  mocks.granted = new Set();
  vi.stubEnv("IGRP_PREVIEW_MODE", "false");
  vi.stubEnv("AUTH_PROVIDER", "igrp-auth");
});
afterEach(() => vi.unstubAllEnvs());

describe("settings hub — Customização card", () => {
  it("hides the customization card when branding is off", async () => {
    vi.stubEnv("IGRP_BRANDING_ENABLED", "false");
    mocks.granted.add("igrp.applications.customize");
    await renderPage();
    expect(cardHrefs()).not.toContain(CUSTOMIZATION);
    expect(screen.queryByText("Personalização")).toBeNull();
    expect(screen.queryByText("Em breve")).toBeNull();
  });

  it("is an active link for users with the customize permission", async () => {
    vi.stubEnv("IGRP_BRANDING_ENABLED", "true");
    mocks.granted.add("igrp.applications.customize");
    await renderPage();
    expect(cardHrefs()).toContain(CUSTOMIZATION);
  });

  it("is hidden from users without it", async () => {
    vi.stubEnv("IGRP_BRANDING_ENABLED", "true");
    await renderPage();
    expect(cardHrefs()).not.toContain(CUSTOMIZATION);
  });
});

describe("settings hub — management cards", () => {
  const cards = {
    "/settings/applications": "igrp.applications.list",
    "/settings/users": "igrp.users.list",
    "/settings/departments": "igrp.departments.list",
    "/settings/accounts": "igrp.client.list",
  };

  it("hides every card whose page the user cannot open", async () => {
    await renderPage();
    for (const href of Object.keys(cards)) {
      expect(cardHrefs()).not.toContain(href);
    }
  });

  it("shows only the cards the user holds the permission for", async () => {
    mocks.granted.add(cards["/settings/users"]);
    await renderPage();
    expect(cardHrefs()).toContain("/settings/users");
    expect(cardHrefs()).not.toContain("/settings/applications");
  });
});

describe("settings hub — board titles", () => {
  it("shows the board titles and descriptions", async () => {
    vi.stubEnv("IGRP_BRANDING_ENABLED", "true");
    for (const p of [
      "igrp.applications.list",
      "igrp.users.list",
      "igrp.departments.list",
      "igrp.client.list",
      "igrp.audit.view",
      "igrp.applications.customize",
    ]) {
      mocks.granted.add(p);
    }
    await renderPage();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Definições" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Escolha o que quer gerir.")).toBeInTheDocument();
    for (const [title, description] of [
      ["Aplicações", "Registe aplicações e organize os menus."],
      ["Utilizadores", "Convites, contas e acessos."],
      ["Departamentos", "Estrutura, perfis e permissões."],
      [
        "Clientes OAuth e contas de serviço",
        "Aplicações e sistemas que acedem às APIs do iGRP.",
      ],
      ["Auditoria", "Entradas, tokens e acessos negados."],
      ["Personalização", "Cores e logótipos da plataforma."],
    ]) {
      expect(screen.getByText(title)).toBeInTheDocument();
      expect(screen.getByText(description)).toBeInTheDocument();
    }
  });

  it("sets the document title to Definições", async () => {
    expect((await generateMetadata()).title).toBe("Definições");
  });
});
