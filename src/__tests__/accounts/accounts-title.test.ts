import { describe, expect, it } from "vitest";

import en from "@/i18n/messages/en.json";
import pt from "@/i18n/messages/pt.json";

describe("accounts area title", () => {
  it("is «Clientes OAuth e contas de serviço»", () => {
    expect(pt.accounts.layout.title).toBe("Clientes OAuth e contas de serviço");
    expect(en.accounts.layout.title).toBe("OAuth clients and service accounts");
  });
});
