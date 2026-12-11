// The login copy comes from the `login` catalog namespace, so an en visitor
// sees English on the form and the carousel instead of the old pt literals.
import type { ReactElement } from "react";

import { igrpMergeMessages } from "@igrp/framework-next/i18n/messages";
import { fireEvent, render, screen } from "@testing-library/react";
import { createTranslator } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithIntl } from "@/__tests__/helpers/intl";
import en from "@/i18n/messages/en.json";
import fr from "@/i18n/messages/fr.json";
import pt from "@/i18n/messages/pt.json";

const { fetchSite, signOut, loc } = vi.hoisted(() => ({
  fetchSite: { value: null as string | null },
  loc: { value: "en" as "pt" | "en" | "fr" },
  signOut: vi.fn(() => new Promise<never>(() => {})),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ has: () => false, get: () => undefined }),
  headers: async () =>
    new Headers(fetchSite.value ? { "sec-fetch-site": fetchSite.value } : {}),
}));
vi.mock("@igrp/framework-next-auth/client", () => ({ signOut }));
vi.mock("next-intl/server", () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({
      locale: loc.value,
      messages: igrpMergeMessages({ defaultLocale: "pt" }, loc.value, {
        pt,
        en,
        fr,
      }) as typeof pt,
      namespace: namespace as "login",
    }),
}));
vi.mock("@/lib/silent-sso", () => ({
  SILENT_SSO_COOKIE: "silent-sso",
  shouldAttemptSilentSso: () => false,
  silentSsoCallbackUrl: () => undefined,
}));
vi.mock("@/i18n/actions", () => ({ setLocale: vi.fn() }));
vi.mock("@igrp/framework-next/i18n/client", () => ({
  IGRPLocaleSwitcher: () => null,
}));
vi.mock("@igrp/framework-next-ui", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  IGRPTemplateLoading: ({ text }: { text: string }) => <p>{text}</p>,
  IGRPAuthCarousel: ({
    carouselItems,
    regionLabel,
    goToSlideLabel,
    pauseLabel,
    playLabel,
  }: {
    carouselItems: { title: string; description: string }[];
    regionLabel: string;
    goToSlideLabel: string;
    pauseLabel: string;
    playLabel: string;
  }) => (
    <ul
      aria-label={regionLabel}
      data-labels={[goToSlideLabel, pauseLabel, playLabel].join("|")}
    >
      {carouselItems.map((item) => (
        <li key={item.title}>
          {item.title} | {item.description}
        </li>
      ))}
    </ul>
  ),
  IGRPAuthForm: ({
    texts,
  }: {
    texts: {
      welcome: string;
      description: string;
      copyright: string;
      igrpLabel: string;
      footerJoin: string;
      nosiLabel: string;
    };
  }) => (
    <div>
      <h1>{texts.welcome}</h1>
      <p>{texts.description}</p>
      <footer>
        {texts.copyright} {texts.igrpLabel} {texts.footerJoin} {texts.nosiLabel}
      </footer>
    </div>
  ),
}));

import AuthPage from "@/app/(auth)/login/page";
import { SessionEndedCompletion } from "@/app/(auth)/login/session-ended-completion";

beforeEach(() => {
  vi.stubEnv("IGRP_PREVIEW_MODE", "false");
  vi.stubEnv("AUTH_PROVIDER", "igrp-auth");
  vi.clearAllMocks();
  fetchSite.value = null;
  loc.value = "en";
});
afterEach(() => vi.unstubAllEnvs());

describe("login page copy", () => {
  it("login shows the board copy", async () => {
    loc.value = "pt";
    render(await AuthPage({ searchParams: Promise.resolve({}) }));

    expect(
      screen.getByRole("heading", {
        name: "Bem-vindo ao Centro de Aplicações",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Inicie sessão com a sua conta institucional para abrir as suas aplicações.",
      ),
    ).toBeInTheDocument();
    const region = screen.getByRole("list", {
      name: "Sobre o Centro de Aplicações",
    });
    expect(region.dataset.labels).toBe("Diapositivo {index}|Pausar|Retomar");
    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual([
      "Todas as aplicações num só lugar | Abra as aplicações a que tem acesso a partir de uma única página.",
      "Acesso controlado | Cada pessoa vê apenas o que o seu perfil e departamento permitem.",
      "Gestão centralizada | Utilizadores, perfis e aplicações geridos a partir das mesmas definições.",
    ]);
    expect(screen.getByRole("contentinfo")).toHaveTextContent(
      "Desenvolvido por iGRP na NOSi",
    );
    expect(pt.app.title).toBe("iGRP | Centro de Aplicações");
  });

  it("renders the English catalog", async () => {
    render(await AuthPage({ searchParams: Promise.resolve({}) }));

    expect(
      screen.getByRole("heading", {
        name: "Welcome to the Application Center",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toHaveTextContent(
      "Developed by iGRP at NOSi",
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });
});

// A link from another site must not end the session (CSRF): it sees the
// normal login; see classifyLogoutEntry.
describe("login page session_ended CSRF gate", () => {
  async function rendersCompletionFor(site: string | null): Promise<boolean> {
    fetchSite.value = site;
    const element = (await AuthPage({
      searchParams: Promise.resolve({ reason: "session_ended" }),
    })) as ReactElement;
    return element.type === SessionEndedCompletion;
  }

  it.each(["cross-site", "same-site"])(
    "shows the normal login to a %s arrival",
    async (site) => {
      expect(await rendersCompletionFor(site)).toBe(false);
    },
  );

  it.each(["same-origin", "none", null])(
    "completes the sign-out for a %s arrival",
    async (site) => {
      expect(await rendersCompletionFor(site)).toBe(true);
    },
  );
});

describe("SessionEndedCompletion", () => {
  it("signs out on mount when no confirmation is needed", () => {
    renderWithIntl(<SessionEndedCompletion needsConfirm={false} />, {
      locale: "en",
    });
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Sign out" })).toBeNull();
  });

  it("waits for the click before signing out", () => {
    renderWithIntl(<SessionEndedCompletion needsConfirm />, { locale: "en" });
    expect(signOut).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});
