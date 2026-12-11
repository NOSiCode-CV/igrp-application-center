// FE-9 (FR-21): error boundaries show the API/public detail when available,
// otherwise generic `errors.*` messages in the current language.

import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/report-error", () => ({ reportError: vi.fn() }));

// Module state: earlier renders inside a provider would record pt-CV, so the
// global boundary's cookie fallback is only reachable with this stubbed.
const { igrpLastFormatLocale } = vi.hoisted(() => ({
  igrpLastFormatLocale: vi.fn<() => string | undefined>(),
}));
vi.mock("@igrp/framework-next/i18n/client", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  igrpLastFormatLocale,
}));

// The framework boundaries own the copy (catalog titles, IGRP_* codes, cookie
// language); the app only contributes the public detail via resolveCopy.
// They read next/navigation, which the global test setup stubs partially.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

import AuthSegmentError from "@/app/(auth)/error";
import RootSegmentError from "@/app/error";
import GlobalError from "@/app/global-error";

import { renderWithIntl } from "../helpers/intl";

// The global setup wraps `render` in a provider; the global boundary must be
// proven without one, so this takes the unwrapped render.
const { render } = await vi.importActual<
  typeof import("@testing-library/react")
>("@testing-library/react");

const withDigest = (digest: string) =>
  Object.assign(new Error("redacted"), { digest });
const withCode = (code: string) => Object.assign(new Error("x"), { code });

afterEach(() => {
  igrpLastFormatLocale.mockReset();
  // biome-ignore lint/suspicious/noDocumentCookie: test cleanup of the locale cookie
  document.cookie = "IGRP_LOCALE=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
});

describe("root error boundary", () => {
  it("shows the public (API) detail carried by the digest", () => {
    renderWithIntl(
      <RootSegmentError
        error={withDigest("1-abc|Utilizador 42 não encontrado")}
        reset={() => {}}
      />,
    );
    expect(
      screen.getByText("Utilizador 42 não encontrado"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Ocorreu um erro nesta secção." }),
    ).toBeInTheDocument();
  });

  it("shows the API detail of an HttpStatusError digest", () => {
    renderWithIntl(
      <RootSegmentError
        error={withDigest("HTTP_STATUS_404|User 42 not found")}
        reset={() => {}}
      />,
    );
    expect(screen.getByText("User 42 not found")).toBeInTheDocument();
  });

  it("falls back to the catalog copy without a detail", () => {
    renderWithIntl(
      <RootSegmentError error={withDigest("12345")} reset={() => {}} />,
    );
    expect(screen.getByText(/se o problema persistir/i)).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Tentar novamente" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/ID de referência:/)).toBeInTheDocument();
  });

  it("maps framework codes to their catalog copy", () => {
    renderWithIntl(
      <RootSegmentError
        error={withCode("IGRP_ACCESS_MANAGEMENT_CONFIG_MISSING")}
        reset={() => {}}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Gestão de acesso não configurada" }),
    ).toBeInTheDocument();
  });
});

describe("(auth) error boundary", () => {
  it("uses the auth copy for untyped errors", () => {
    renderWithIntl(
      <AuthSegmentError error={new Error("boom")} reset={() => {}} />,
    );
    expect(
      screen.getByRole("heading", {
        name: "Não foi possível concluir a autenticação.",
      }),
    ).toBeInTheDocument();
  });
});

describe("global error boundary (no providers)", () => {
  it("uses the IGRP_LOCALE cookie for <html lang> and its inline copy", () => {
    // biome-ignore lint/suspicious/noDocumentCookie: sets up the locale cookie
    document.cookie = "IGRP_LOCALE=en";
    // Rendering <html> inside a container is fine for this assertion.
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<GlobalError error={withDigest("12345")} reset={() => {}} />);
    expect(
      screen.getByRole("heading", { name: "An unexpected error occurred." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
    expect(document.querySelector("html[lang='en-GB']")).not.toBeNull();
  });

  it("prefers the format locale the provider last rendered with", () => {
    igrpLastFormatLocale.mockReturnValue("pt-PT");
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<GlobalError error={withDigest("12345")} reset={() => {}} />);
    expect(document.querySelector("html[lang='pt-PT']")).not.toBeNull();
  });

  it("shows the API detail when present", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <GlobalError
        error={withDigest("1-abc|Serviço indisponível: manutenção")}
        reset={() => {}}
      />,
    );
    expect(
      screen.getByText("Serviço indisponível: manutenção"),
    ).toBeInTheDocument();
    expect(document.querySelector("html[lang='pt-CV']")).not.toBeNull();
  });
});

import HomeError from "@/app/(igrp)/(home)/error";
import ProfileError from "@/app/(igrp)/(home)/profile/error";

const reference =
  "Tente novamente. Se o problema continuar, contacte o suporte e indique a referência abc123.";

describe("page error boundaries", () => {
  it("the workspace error names the page", () => {
    renderWithIntl(<HomeError error={withDigest("abc123")} reset={() => {}} />);
    expect(
      screen.getByText("Não foi possível carregar a página inicial."),
    ).toBeInTheDocument();
    expect(screen.getByText(reference)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tentar novamente" }),
    ).toBeInTheDocument();
  });

  it("without a digest the description has no reference", () => {
    renderWithIntl(<HomeError error={new Error("x")} reset={() => {}} />);
    expect(
      screen.getByText(
        "Tente novamente. Se o problema continuar, contacte o suporte.",
      ),
    ).toBeInTheDocument();
  });

  it("the profile has its own error page", () => {
    renderWithIntl(
      <ProfileError error={withDigest("abc123")} reset={() => {}} />,
    );
    expect(
      screen.getByText("Não foi possível carregar o seu perfil."),
    ).toBeInTheDocument();
    expect(screen.getByText(reference)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tentar novamente" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Voltar ao início" }),
    ).toHaveAttribute("href", "/");
  });
});
