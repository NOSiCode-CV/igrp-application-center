import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { UserSessionsTab } from "@/features/users/components/user-sessions-tab";

import { IntlWrapper } from "../../helpers/intl";

const mocks = vi.hoisted(() => ({
  session: { current: undefined as unknown },
  kill: vi.fn(),
  igrpToast: vi.fn(),
}));

vi.mock("@igrp/igrp-framework-react-design-system", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useIGRPToast: () => ({ igrpToast: mocks.igrpToast }),
}));

vi.mock("@/features/users/use-users", () => ({
  useUserSession: () => ({ data: mocks.session.current, isLoading: false }),
  useKillUserSession: () => ({ mutateAsync: mocks.kill, isPending: false }),
}));

const mockSession = {
  sessionId: "abc123def456",
  status: "ACTIVE",
  startedAt: "2026-05-14T09:00:00Z",
  lastSeenAt: "2026-05-14T09:10:00Z",
  clientIp: "197.220.1.1",
};

function renderTab() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <IntlWrapper>
        <UserSessionsTab username="u1" userName="Tânia dos Santos" />
      </IntlWrapper>
    </QueryClientProvider>,
  );
}

async function openDialog() {
  await userEvent.click(
    screen.getByRole("button", { name: "Terminar sessão" }),
  );
  return screen.findByRole("alertdialog");
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.session.current = mockSession;
});

describe("UserSessionsTab", () => {
  it("renders the active session row", () => {
    renderTab();
    expect(screen.getByText(/abc123/i)).toBeInTheDocument();
    expect(screen.getByText(/197\.220\.1\.1/)).toBeInTheDocument();
  });

  it("ending a session needs a reason", async () => {
    mocks.kill.mockResolvedValue({ success: true });
    renderTab();
    const dialog = await openDialog();
    expect(
      within(dialog).getByText("Terminar a sessão de Tânia dos Santos?"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "O utilizador sai da plataforma de imediato e tem de iniciar sessão novamente.",
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Motivo")).toBeInTheDocument();
    expect(
      within(dialog).getByText("Fica registado na auditoria."),
    ).toBeInTheDocument();

    const action = within(dialog).getByRole("button", {
      name: "Terminar sessão",
    });
    await userEvent.click(action);
    expect(mocks.kill).not.toHaveBeenCalled();

    await userEvent.type(
      within(dialog).getByLabelText("Motivo"),
      "Atividade suspeita",
    );
    await userEvent.click(action);
    await waitFor(() =>
      expect(mocks.kill).toHaveBeenCalledWith(
        expect.objectContaining({
          sessionId: "abc123def456",
          reason: "Atividade suspeita",
          userExternalId: "u1",
        }),
      ),
    );
  });

  it("keeps the dialog open when the request fails", async () => {
    // The DS reports the rejected action globally; keep it out of the run.
    vi.stubGlobal("reportError", vi.fn());
    mocks.kill.mockResolvedValue({ success: false, error: "boom" });
    renderTab();
    const dialog = await openDialog();
    await userEvent.type(within(dialog).getByLabelText("Motivo"), "Teste");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Terminar sessão" }),
    );
    await waitFor(() => expect(mocks.igrpToast).toHaveBeenCalled());
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("empty state explains", () => {
    mocks.session.current = undefined;
    renderTab();
    expect(screen.getByText("Sem sessões ativas")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Este utilizador não tem nenhuma sessão iniciada neste momento.",
      ),
    ).toBeInTheDocument();
  });
});
