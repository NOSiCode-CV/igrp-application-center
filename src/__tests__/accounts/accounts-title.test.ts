import { describe, expect, it } from "vitest";

import en from "@/i18n/messages/en.json";
import pt from "@/i18n/messages/pt.json";

describe("accounts area title", () => {
  it("is «Contas e serviços» (board T12)", () => {
    expect(pt.accounts.layout.title).toBe("Contas e serviços");
    expect(en.accounts.layout.title).toBe("Accounts and services");
  });
});
