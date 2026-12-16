import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { toast, search } = vi.hoisted(() => ({
  toast: vi.fn(),
  search: { value: "convite=aceite" },
}));
vi.mock("@igrp/igrp-framework-react-design-system", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useIGRPToast: () => ({ igrpToast: toast }),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(search.value),
}));

import { renderWithIntl } from "@/__tests__/helpers/intl";
import { InviteAcceptedToast } from "@/features/users/components/invite/invite-accepted-toast";

describe("InviteAcceptedToast", () => {
  let replace: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    toast.mockClear();
    replace = vi.spyOn(window.history, "replaceState");
  });
  afterEach(() => replace.mockRestore());

  it("shows the accepted toast once and clears the query", () => {
    search.value = "convite=aceite";
    renderWithIntl(<InviteAcceptedToast />);
    expect(toast).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "success",
        id: "invite.accepted",
        title: "Convite aceite",
        description:
          "Já pode usar as aplicações a que o convite lhe dá acesso.",
      }),
    );
    expect(replace).toHaveBeenCalledWith(null, "", "/");
  });

  it("names the department the accept flow left (board T21)", () => {
    search.value = "convite=aceite";
    sessionStorage.setItem(
      "igrp.invite.acceptedDepartment",
      "Recursos Humanos",
    );
    renderWithIntl(<InviteAcceptedToast />);
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        description: "Já tem acesso a Recursos Humanos.",
      }),
    );
    expect(sessionStorage.getItem("igrp.invite.acceptedDepartment")).toBeNull();
  });

  it("keeps other query params", () => {
    search.value = "convite=aceite&x=1";
    renderWithIntl(<InviteAcceptedToast />);
    expect(replace).toHaveBeenCalledWith(null, "", "/?x=1");
  });

  it("does nothing without the query", () => {
    search.value = "";
    renderWithIntl(<InviteAcceptedToast />);
    expect(toast).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });
});
