import { describe, expect, it, vi } from "vitest";

import pt from "@/i18n/messages/pt.json";

vi.mock("next-intl/server", () => ({
  getTranslations: async (ns: string) => (key: string) =>
    (pt as unknown as Record<string, Record<string, string>>)[ns][key],
}));

import { getBreadcrumbRouteLabels } from "@/lib/breadcrumbs";

describe("breadcrumb route labels", () => {
  it("route labels are Portuguese", async () => {
    expect(await getBreadcrumbRouteLabels()).toMatchObject({
      "/settings": "Definições",
      "/settings/applications": "Aplicações",
      "/settings/users": "Utilizadores",
      "/settings/departments": "Departamentos",
      "/settings/accounts": "Clientes OAuth e contas de serviço",
      "/settings/accounts/clients": "Clientes OAuth",
      "/settings/accounts/services": "Contas de serviço",
      "/settings/accounts/clients/new": "Novo",
      "/settings/accounts/services/new": "Novo",
      "/settings/audit": "Auditoria",
      "/settings/customization": "Personalização",
      "/profile": "Perfil",
    });
  });
});
