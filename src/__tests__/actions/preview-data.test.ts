// Preview mode (IGRP_PREVIEW_MODE=true) shows every screen with sample data:
// the real actions run against the in-memory fake client, no API.

import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

vi.mock("next-intl/server", () => ({
  getLocale: async () => "pt",
  getTranslations: async () => (key: string) => key,
}));
// Bypass → super-admin in the framework; the guarded actions need that answer.
vi.mock("@igrp/framework-next", () => ({ igrpAuthorize: async () => true }));

import {
  getApplicationByCode,
  getApplications,
  getMenus,
} from "@/actions/applications";
import { getAccessReport, getSettingsReport } from "@/actions/audit-reports";
import {
  createDepartment,
  getDepartments,
  getRoles,
} from "@/actions/departments";
import {
  createOAuthClient,
  getOAuthClient,
  listOAuthClients,
} from "@/actions/oauth-clients";
import { listServiceAccounts } from "@/actions/service-accounts";
import {
  getCurrentUser,
  getCurrentUserApplications,
  getUserInvitations,
  getUsers,
  updateUserStatus,
} from "@/actions/user";
import { getUserAuditLogs } from "@/actions/user-audit";
import { getUserSession } from "@/actions/user-sessions";
import { resetPreviewStore } from "@/temp/preview/fake-client";

const lastWeek = () => ({
  startDate: new Date(Date.now() - 7 * 86_400_000).toISOString(),
  endDate: new Date().toISOString(),
  page: 0,
  size: 20,
});

function data<T>(result: { success: boolean; data?: T }): T {
  expect(result).toMatchObject({ success: true });
  return result.data as T;
}

beforeAll(() => vi.stubEnv("IGRP_PREVIEW_MODE", "true"));
afterAll(() => vi.unstubAllEnvs());
beforeEach(() => resetPreviewStore());

describe("preview mode sample data", () => {
  it("lists users, with an inactive one, and invitations", async () => {
    const users = data(await getUsers());
    expect(users.length).toBeGreaterThan(10);
    expect(users.some((u) => u.status === "INACTIVE")).toBe(true);
    expect(data(await getUserInvitations()).length).toBeGreaterThan(0);
  });

  it("gives a current user with applications", async () => {
    expect(data(await getCurrentUser()).status).toBe("ACTIVE");
    expect(data(await getCurrentUserApplications()).length).toBeGreaterThan(0);
  });

  it("lists a nested department tree with roles", async () => {
    const departments = data(await getDepartments());
    const child = departments.find((d) => d.code === "DAF_RH");
    const parent = departments.find((d) => d.code === child?.parentCode);
    expect(
      departments.find((d) => d.code === parent?.parentCode),
    ).toBeDefined();
    expect(data(await getRoles("DSI")).length).toBeGreaterThan(1);
  });

  it("lists applications and their menus", async () => {
    expect(data(await getApplications()).length).toBeGreaterThan(5);
    expect(data(await getApplicationByCode("APP_CENTER")).code).toBe(
      "APP_CENTER",
    );
    expect(data(await getMenus("APP_CENTER")).length).toBeGreaterThan(0);
  });

  it("lists OAuth clients without their secret, and service accounts", async () => {
    const clients = data(await listOAuthClients());
    expect(clients.length).toBeGreaterThan(3);
    expect(clients.every((c) => !("clientSecret" in c))).toBe(true);
    expect(data(await listServiceAccounts()).length).toBeGreaterThan(0);
  });

  it("returns audit logs, both reports and a session", async () => {
    const me = data(await getCurrentUser());
    expect(
      data(await getUserAuditLogs(me.id, { page: 0, size: 10 })).content,
    ).toHaveLength(10);
    expect(
      data(await getAccessReport(lastWeek())).content.length,
    ).toBeGreaterThan(0);
    expect(
      data(await getSettingsReport(lastWeek())).content.length,
    ).toBeGreaterThan(0);
    expect(data(await getUserSession(me.username ?? "")).status).toBe("ACTIVE");
  });

  it("keeps writes for the next read", async () => {
    await createDepartment({ code: "NOVO", name: "Novo departamento" });
    expect(data(await getDepartments()).some((d) => d.code === "NOVO")).toBe(
      true,
    );

    const user = data(await getUsers())[1];
    await updateUserStatus(user.id, "INACTIVE");
    expect(data(await getUsers()).find((u) => u.id === user.id)?.status).toBe(
      "INACTIVE",
    );

    const created = data(
      await createOAuthClient({
        clientId: "novo-cliente",
        clientName: "Novo cliente",
        scopes: ["api.read"],
        grantTypes: ["client_credentials"],
        applicationCode: "APP_CENTER",
      }),
    );
    expect(created.clientSecret).toBeTruthy();
    expect(data(await getOAuthClient(created.id)).clientId).toBe(
      "novo-cliente",
    );
  });

  it("answers 404 for a user without a session", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await getUserSession("vasco.cabral")).toMatchObject({
      success: false,
      status: 404,
    });
  });
});
