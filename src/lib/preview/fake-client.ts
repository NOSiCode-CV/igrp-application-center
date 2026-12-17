import "server-only";

import {
  type AccessManagementClient,
  type ApiResponse,
  type ApplicationDTO,
  type DepartmentDTO,
  DepartmentStatus,
  type GlobalConfigurationDTO,
  IdentifierType,
  type InvitationDTO,
  InvitationStatus,
  type MenuEntryDTO,
  type OAuthClientDTO,
  type PageResponse,
  type PermissionDTO,
  type RoleDepartmentDTO,
  type RoleDTO,
  type ServiceAccountDTO,
  type ServiceAccountRequestDTO,
  SessionStatus,
  Status,
} from "@igrp/platform-access-management-client-ts";

import * as F from "./fixtures";

/*
 * In-memory stand-in for the Access Management SDK client, used only under
 * auth bypass (see getClientAccess). Reads come from ./fixtures; writes change
 * the store for the life of the server process so flows can be demonstrated.
 * shortcut: covers the SDK methods src/actions calls; add a method here when an
 * action starts calling a new one.
 */

function seed() {
  const now = Date.now();
  const clone = structuredClone;
  const oauthClients = F.seedOAuthClients(now);
  return {
    departments: clone(F.DEPARTMENTS),
    roles: clone(F.ROLES),
    permissions: clone(F.DEPARTMENT_PERMISSIONS),
    availablePermissions: clone(F.AVAILABLE_PERMISSIONS),
    resources: clone(F.DEPARTMENT_RESOURCES),
    availableResources: clone(F.AVAILABLE_RESOURCES),
    applications: F.seedApplications(now),
    departmentApps: clone(F.DEPARTMENT_APPLICATIONS),
    menus: F.seedMenus(now),
    departmentMenus: clone(F.DEPARTMENT_MENUS),
    users: clone(F.USERS),
    userRoles: clone(F.USER_ROLES),
    activeRole: { ...F.USER_ROLES[F.CURRENT_USER_ID][0] } as RoleDepartmentDTO,
    favorites: [...F.FAVORITE_APPS],
    recents: F.RECENT_APPS.map(([code, hours]) => ({
      code,
      at: new Date(now - hours * 3_600_000).toISOString(),
    })),
    invitations: F.seedInvitations(now),
    oauthClients,
    serviceAccounts: F.seedServiceAccounts(now).map((sa) => ({
      ...sa,
      clientId:
        oauthClients.find((c) => c.id === sa.oauthClientId)?.clientId ?? "",
    })),
    sessions: F.seedSessions(now),
    auditLogs: F.seedAuditLogs(now),
    accessReport: F.seedAccessReport(now),
    settingsReport: F.seedSettingsReport(now),
    globalConfig: new Map<string, GlobalConfigurationDTO>(),
    nextId: 1000,
  };
}

type Store = ReturnType<typeof seed>;

// On globalThis: Next can load this module more than once per process (one
// graph per route bundle); every copy must share the same store.
const holder = globalThis as { __igrpPreviewStore?: Store };
function store(): Store {
  holder.__igrpPreviewStore ??= seed();
  return holder.__igrpPreviewStore;
}

/** Test hook: start again from the fixtures. */
export function resetPreviewStore() {
  holder.__igrpPreviewStore = undefined;
}

const ok = <T>(data: T): Promise<ApiResponse<T>> =>
  Promise.resolve({ data, status: 200, statusText: "OK" });

// Same shape the SDK throws, so toActionError reads the status and message.
function fail(status: number, message: string): never {
  throw { status, message };
}

function must<T>(value: T | undefined, what: string): T {
  if (value === undefined) fail(404, `${what} não encontrado.`);
  return value;
}

const like = (value: string | null | undefined, query?: string) =>
  !query || (value ?? "").toLowerCase().includes(query.toLowerCase());

function page<T>(
  rows: T[],
  { page: n = 0, size = 20 }: { page?: number; size?: number },
): PageResponse<T> {
  const content = rows.slice(n * size, n * size + size);
  const totalPages = Math.max(1, Math.ceil(rows.length / size));
  return {
    content,
    totalElements: rows.length,
    totalPages,
    size,
    number: n,
    first: n === 0,
    last: n >= totalPages - 1,
    empty: content.length === 0,
  };
}

function inRange(timestamp: string | undefined, start?: string, end?: string) {
  const t = Date.parse(timestamp ?? "");
  return (!start || t >= Date.parse(start)) && (!end || t <= Date.parse(end));
}

const newest = <T extends { timestamp?: string }>(rows: T[]) =>
  [...rows].sort((a, b) =>
    (b.timestamp ?? "").localeCompare(a.timestamp ?? ""),
  );

// ── Lookups ─────────────────────────────────────────────────────────────────

function app(s: Store, code: string): ApplicationDTO {
  const found = must(
    s.applications.find((a) => a.code === code),
    "Aplicação",
  );
  return {
    ...found,
    departments: Object.entries(s.departmentApps)
      .filter(([, codes]) => codes.includes(code))
      .map(([dept]) => dept),
  };
}

const dept = (s: Store, code: string) =>
  must(
    s.departments.find((d) => d.code === code),
    "Departamento",
  );

const role = (s: Store, departmentCode: string, code: string) =>
  must(
    s.roles.find((r) => r.code === code && r.departmentCode === departmentCode),
    "Perfil",
  );

const user = (s: Store, id: string) =>
  must(
    s.users.find((u) => u.id === id),
    "Utilizador",
  );

function userRoles(s: Store, id: string): RoleDTO[] {
  return (s.userRoles[id] ?? []).flatMap(({ departmentCode, roleCode }) =>
    s.roles.filter(
      (r) => r.code === roleCode && r.departmentCode === departmentCode,
    ),
  );
}

function userDepartments(s: Store, id: string): DepartmentDTO[] {
  const codes = new Set((s.userRoles[id] ?? []).map((r) => r.departmentCode));
  return s.departments.filter((d) => codes.has(d.code));
}

function userApps(s: Store, id: string): ApplicationDTO[] {
  const codes = new Set(
    userDepartments(s, id).flatMap((d) => s.departmentApps[d.code] ?? []),
  );
  return [...codes]
    .map((code) => app(s, code))
    .filter((a) => a.status === Status.ACTIVE);
}

function invitation(s: Store, id: number): InvitationDTO {
  return must(
    s.invitations.find((i) => i.id === id),
    "Convite",
  );
}

const oauth = (s: Store, id: string) =>
  must(
    s.oauthClients.find((c) => c.id === id),
    "Cliente OAuth",
  );

const account = (s: Store, id: string) =>
  must(
    s.serviceAccounts.find((a) => a.id === id),
    "Conta de serviço",
  );

function allPermissions(s: Store): PermissionDTO[] {
  return Object.values(s.permissions).flat();
}

function secret() {
  return `prev_${crypto.randomUUID().replace(/-/g, "")}`;
}

function toOAuthClient(
  s: Store,
  request: Parameters<
    AccessManagementClient["oauthClients"]["createOAuthClient"]
  >[0],
  base?: OAuthClientDTO,
): OAuthClientDTO {
  const application = s.applications.find(
    (a) => a.id === request.applicationId,
  );
  return {
    id: base?.id ?? crypto.randomUUID(),
    accessTokenTtl: 900,
    refreshTokenTtl: 86_400,
    authorizationCodeTtl: 300,
    redirectUris: [],
    ...base,
    ...request,
    applicationCode: application?.code,
    active: request.active ?? base?.active ?? true,
    updatedAt: new Date().toISOString(),
    createdAt: base?.createdAt ?? new Date().toISOString(),
  };
}

function toServiceAccount(
  s: Store,
  request: ServiceAccountRequestDTO,
  base?: ServiceAccountDTO,
): ServiceAccountDTO {
  const client = oauth(s, request.oauthClientId);
  const permissions = allPermissions(s);
  return {
    id: base?.id ?? crypto.randomUUID(),
    name: request.name,
    description: request.description,
    active: request.active ?? base?.active ?? true,
    oauthClientId: client.id,
    clientId: client.clientId,
    applicationId: request.applicationId,
    applicationCode: client.applicationCode,
    roles: (request.roleIds ?? []).flatMap((id) =>
      s.roles
        .filter((r) => r.id === id)
        .map((r) => ({ id, code: r.code, departmentCode: r.departmentCode })),
    ),
    permissions: (request.permissionIds ?? []).flatMap((id) =>
      permissions.filter((p) => p.id === id).map((p) => ({ id, name: p.name })),
    ),
    createdAt: base?.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function menu(s: Store, appCode: string, code: string) {
  return must(
    s.menus.find((m) => m.applicationCode === appCode && m.code === code),
    "Menu",
  );
}

/** Moves entries named by `codes` between two per-department lists. */
function move<T>(
  from: Record<string, T[]>,
  to: Record<string, T[]>,
  key: string,
  codes: string[],
  codeOf: (item: T) => string | undefined,
) {
  const moving = (from[key] ?? []).filter((x) =>
    codes.includes(codeOf(x) ?? ""),
  );
  from[key] = (from[key] ?? []).filter((x) => !moving.includes(x));
  to[key] = [...(to[key] ?? []), ...moving];
}

// ── The client ──────────────────────────────────────────────────────────────

type FakeClient = {
  [K in keyof AccessManagementClient]?: Partial<AccessManagementClient[K]>;
};

function createClient(): FakeClient {
  const s = store();
  const me = () => user(s, F.CURRENT_USER_ID);

  return {
    users: {
      getUsers: (filters) =>
        ok(
          s.users.filter((u) => {
            const depts = userDepartments(s, u.id).map((d) => d.code);
            return (
              like(u.name, filters?.name) &&
              like(u.email, filters?.email) &&
              (!filters?.departmentCode ||
                depts.includes(filters.departmentCode)) &&
              (!filters?.applicationCode ||
                userApps(s, u.id).some(
                  (a) => a.code === filters.applicationCode,
                ))
            );
          }),
        ),
      getUser: (id) => ok(user(s, id)),
      getCurrentUser: () => ok(me()),
      updateUser: (id, dto) => {
        Object.assign(user(s, id), dto, { id });
        return ok(user(s, id));
      },
      updateCurrentUser: (dto) => {
        Object.assign(me(), dto, { id: F.CURRENT_USER_ID });
        return ok(me());
      },
      updateUserStatus: (id, value) => {
        user(s, id).status = value as Status;
        return ok(user(s, id));
      },
      getUserRoles: (id) => ok(userRoles(s, user(s, id).id)),
      getCurrentUserRoles: () => ok(userRoles(s, F.CURRENT_USER_ID)),
      addRolesToUser: (id, departmentCode, request) => {
        const codes = Array.isArray(request) ? request : request.roles;
        s.userRoles[user(s, id).id] ??= [];
        const list = s.userRoles[id];
        for (const roleCode of codes) {
          role(s, departmentCode, roleCode);
          if (
            !list.some(
              (r) =>
                r.roleCode === roleCode && r.departmentCode === departmentCode,
            )
          )
            list.push({ departmentCode, roleCode });
        }
        return ok(role(s, departmentCode, codes[0]));
      },
      removeRolesFromUser: (id, departmentCode, roleCodes) => {
        const removed = role(s, departmentCode, roleCodes[0]);
        s.userRoles[id] = (s.userRoles[id] ?? []).filter(
          (r) =>
            r.departmentCode !== departmentCode ||
            !roleCodes.includes(r.roleCode),
        );
        return ok(removed);
      },
      getUserDepartments: (id) => ok(userDepartments(s, user(s, id).id)),
      getCurrentUserDepartments: () =>
        ok(userDepartments(s, F.CURRENT_USER_ID)),
      getUserApplications: (id) => ok(userApps(s, user(s, id).id)),
      getCurrentUserApplications: (name) =>
        ok(userApps(s, F.CURRENT_USER_ID).filter((a) => like(a.name, name))),
      getCurrentUserFavoriteApplications: (name) =>
        ok(
          s.favorites
            .map((code) => app(s, code))
            .filter((a) => like(a.name, name)),
        ),
      addCurrentUserFavoriteApplication: (code) => {
        if (!s.favorites.includes(code)) s.favorites.push(code);
        return ok(app(s, code));
      },
      removeCurrentUserFavoriteApplication: (code) => {
        s.favorites = s.favorites.filter((c) => c !== code);
        return ok(app(s, code));
      },
      getCurrentUserRecentApplications: (name, max) =>
        ok(
          s.recents
            .map(({ code, at }) => ({ ...app(s, code), lastAccess: at }))
            .filter((a) => like(a.name, name))
            .slice(0, max ? Number(max) : undefined),
        ),
      registerCurrentUserApplicationAccess: (code) => {
        const entry = { code, at: new Date().toISOString() };
        s.recents = [entry, ...s.recents.filter((r) => r.code !== code)];
        return ok({ ...app(s, code), lastAccess: entry.at });
      },
      getCurrentUserActiveRole: () => ok(s.activeRole),
      setCurrentUserActiveRole: (body) => {
        s.activeRole = { ...body };
        return ok(s.activeRole);
      },
      getUserInvitations: (email) =>
        ok(s.invitations.filter((i) => like(i.identifierValue, email))),
      inviteUser: ({ email, departmentCode, roles }) => {
        s.nextId += 1;
        const created: InvitationDTO = {
          id: s.nextId,
          identifierType: IdentifierType.EMAIL,
          identifierValue: email,
          status: InvitationStatus.PENDING,
          invitationDate: new Date().toISOString(),
          expiry: new Date(Date.now() + 7 * 86_400_000).toISOString(),
          invitedBy: me().username ?? "",
          invitationUrl: `/invite/preview-token-${s.nextId}`,
          department: {
            code: departmentCode,
            description: dept(s, departmentCode).name,
          },
          roles: roles.map((code) => ({
            code,
            description: role(s, departmentCode, code).name ?? code,
          })),
        };
        s.invitations.unshift(created);
        return ok(created);
      },
      resendUserInvitation: (id) => {
        const found = invitation(s, id);
        found.status = InvitationStatus.PENDING;
        found.expiry = new Date(Date.now() + 7 * 86_400_000).toISOString();
        return ok(found);
      },
      cancelUserInvitation: (id) => {
        invitation(s, id).status = InvitationStatus.CANCELED;
        return ok(invitation(s, id));
      },
      getUserInvitation: (id) => ok(invitation(s, id)),
      getUserInvitationByToken: (token) =>
        ok(
          must(
            s.invitations.find((i) => i.invitationUrl?.endsWith(token)),
            "Convite",
          ),
        ),
      respondUserInvitation: (response, token) => {
        const found = must(
          s.invitations.find((i) => i.invitationUrl?.endsWith(token)),
          "Convite",
        );
        found.status = response.accept
          ? InvitationStatus.ACCEPTED
          : InvitationStatus.REJECTED;
        return ok(found);
      },
      validateInvitationEmail: ({ token }) =>
        ok({ token, message: "Código enviado (pré-visualização: 123456)." }),
      validateInvitationOtp: ({ token }) =>
        ok({ token, message: "Código validado." }),
      getUserMetadata: (id) =>
        ok({ userId: id, metadata: user(s, id).metadata ?? {} }),
      updateUserMetadata: (id, { metadata }) => {
        user(s, id).metadata = metadata;
        return ok({ userId: id, metadata });
      },
    },

    roles: {
      getRoleByCode: (code) =>
        ok(
          must(
            s.roles.find((r) => r.code === code),
            "Perfil",
          ),
        ),
      getRoleById: (id) =>
        ok(
          must(
            s.roles.find((r) => r.id === id),
            "Perfil",
          ),
        ),
    },

    departments: {
      getDepartments: () => ok(s.departments),
      createDepartment: (request) => {
        if (s.departments.some((d) => d.code === request.code))
          fail(409, `Já existe um departamento com o código ${request.code}.`);
        s.nextId += 1;
        const created = {
          status: DepartmentStatus.ACTIVE,
          ...request,
          id: s.nextId,
        };
        s.departments.push(created);
        return ok(created);
      },
      updateDepartment: (code, request) => {
        Object.assign(dept(s, code), request);
        return ok(dept(s, code));
      },
      deleteDepartment: (code) => {
        dept(s, code);
        if (s.departments.some((d) => d.parentCode === code))
          fail(409, "O departamento tem subdepartamentos.");
        s.departments = s.departments.filter((d) => d.code !== code);
        return ok(code);
      },
      getDepartmentApplications: (code) =>
        ok((s.departmentApps[code] ?? []).map((a) => app(s, a))),
      getAvailableApplications: (code) =>
        ok(
          s.applications
            .filter((a) => !(s.departmentApps[code] ?? []).includes(a.code))
            .map((a) => app(s, a.code)),
        ),
      addApplicationsToDepartment: (code, appCodes) => {
        const list = new Set([...(s.departmentApps[code] ?? []), ...appCodes]);
        s.departmentApps[code] = [...list];
        return ok(code);
      },
      removeApplicationsFromDepartment: (code, appCodes) => {
        s.departmentApps[code] = (s.departmentApps[code] ?? []).filter(
          (a) => !appCodes.includes(a),
        );
        return ok(code);
      },
      getDepartmentMenus: (appCode, code) => {
        const assigned = s.departmentMenus[`${appCode}|${code}`] ?? [];
        return ok(
          s.menus.filter(
            (m) => m.applicationCode === appCode && assigned.includes(m.code),
          ),
        );
      },
      getAvailableMenus: (appCode, code) => {
        const assigned = s.departmentMenus[`${appCode}|${code}`] ?? [];
        return ok(
          s.menus.filter(
            (m) => m.applicationCode === appCode && !assigned.includes(m.code),
          ),
        );
      },
      addMenusToDepartment: (appCode, code, menuCodes) => {
        const key = `${appCode}|${code}`;
        s.departmentMenus[key] = [
          ...new Set([...(s.departmentMenus[key] ?? []), ...menuCodes]),
        ];
        return ok(code);
      },
      removeMenusFromDepartment: (appCode, code, menuCodes) => {
        const key = `${appCode}|${code}`;
        s.departmentMenus[key] = (s.departmentMenus[key] ?? []).filter(
          (m) => !menuCodes.includes(m),
        );
        return ok(code);
      },
      getDepartmentResources: (code) => ok(s.resources[code] ?? []),
      getAvailableResources: (code) => ok(s.availableResources[code] ?? []),
      addResourcesToDepartment: (code, names) => {
        move(s.availableResources, s.resources, code, names, (r) => r.name);
        return ok(code);
      },
      removeResourcesFromDepartment: (code, names) => {
        move(s.resources, s.availableResources, code, names, (r) => r.name);
        return ok(code);
      },
      getDepartmentPermissions: (code) => ok(s.permissions[code] ?? []),
      getAvailablePermissions: (code) => ok(s.availablePermissions[code] ?? []),
      addPermissionsToDepartment: (code, names) => {
        move(s.availablePermissions, s.permissions, code, names, (p) => p.name);
        return ok(code);
      },
      removePermissionsFromDepartment: (code, names) => {
        move(s.permissions, s.availablePermissions, code, names, (p) => p.name);
        return ok(code);
      },
      getRoles: (code, roleCode) =>
        ok(
          s.roles.filter(
            (r) =>
              r.departmentCode === code && (!roleCode || r.code === roleCode),
          ),
        ),
      createRole: (code, request) => {
        dept(s, code);
        if (
          s.roles.some(
            (r) => r.departmentCode === code && r.code === request.code,
          )
        )
          fail(409, `Já existe um perfil com o código ${request.code}.`);
        s.nextId += 1;
        const created: RoleDTO = {
          ...request,
          id: s.nextId,
          departmentCode: code,
          status: Status.ACTIVE,
          permissions: [],
        };
        s.roles.push(created);
        return ok(created);
      },
      updateRole: (code, roleCode, request) => {
        Object.assign(role(s, code, roleCode), request);
        return ok(role(s, code, roleCode));
      },
      deleteRole: (code, roleCode) => {
        role(s, code, roleCode);
        s.roles = s.roles.filter(
          (r) => !(r.departmentCode === code && r.code === roleCode),
        );
        return ok(true);
      },
      getPermissionsByRole: (code, roleCode) => {
        const names = role(s, code, roleCode).permissions;
        return ok(allPermissions(s).filter((p) => names.includes(p.name)));
      },
      addPermissionsToRole: (code, roleCode, names) => {
        const found = role(s, code, roleCode);
        found.permissions = [...new Set([...found.permissions, ...names])];
        return ok(found);
      },
      removePermissionsFromRole: (code, roleCode, names) => {
        const found = role(s, code, roleCode);
        found.permissions = found.permissions.filter((p) => !names.includes(p));
        return ok(found);
      },
    },

    applications: {
      getApplications: (filters) =>
        ok(
          s.applications
            .map((a) => app(s, a.code))
            .filter(
              (a) =>
                like(a.code, filters?.code) &&
                like(a.name, filters?.name) &&
                (!filters?.slug || a.slug === filters.slug) &&
                (!filters?.type || a.type === filters.type) &&
                (!filters?.departmentCode ||
                  a.departments.includes(filters.departmentCode)),
            ),
        ),
      getApplicationByCode: (code) => ok(app(s, code)),
      createApplication: (request) => {
        if (s.applications.some((a) => a.code === request.code))
          fail(409, `Já existe uma aplicação com o código ${request.code}.`);
        s.nextId += 1;
        s.applications.push({
          ...request,
          id: s.nextId,
          status: Status.ACTIVE,
          owner: me().username,
          createdBy: me().username,
          createdDate: new Date().toISOString(),
        });
        return ok(app(s, request.code));
      },
      updateApplication: (code, request) => {
        const found = must(
          s.applications.find((a) => a.code === code),
          "Aplicação",
        );
        Object.assign(found, request, {
          lastModifiedBy: me().username,
          lastModifiedDate: new Date().toISOString(),
        });
        return ok(app(s, found.code));
      },
      deleteApplication: (code) => {
        const found = app(s, decodeURIComponent(code));
        s.applications = s.applications.filter((a) => a.code !== found.code);
        s.menus = s.menus.filter((m) => m.applicationCode !== found.code);
        return ok(found.code);
      },
      getMenus: (code) =>
        ok(
          s.menus.filter((m) => m.applicationCode === decodeURIComponent(code)),
        ),
      createMenu: (appCode, request) => {
        const code = decodeURIComponent(appCode);
        app(s, code);
        if (
          s.menus.some(
            (m) => m.applicationCode === code && m.code === request.code,
          )
        )
          fail(409, `Já existe um menu com o código ${request.code}.`);
        s.nextId += 1;
        const created: MenuEntryDTO = {
          ...request,
          id: s.nextId,
          applicationCode: code,
          roles: [],
          createdBy: me().username,
          createdDate: new Date().toISOString(),
        };
        s.menus.push(created);
        return ok(created);
      },
      updateMenu: (appCode, menuCode, request) => {
        const found = menu(
          s,
          decodeURIComponent(appCode),
          decodeURIComponent(menuCode),
        );
        Object.assign(found, request);
        return ok(found);
      },
      deleteMenu: (appCode, menuCode) => {
        const found = menu(
          s,
          decodeURIComponent(appCode),
          decodeURIComponent(menuCode),
        );
        s.menus = s.menus.filter(
          (m) =>
            m !== found &&
            !(
              m.applicationCode === found.applicationCode &&
              m.parentCode === found.code
            ),
        );
        return ok(found.code);
      },
      addRolesToMenu: (appCode, menuCode, departmentCode, roleCodes) => {
        const found = menu(
          s,
          decodeURIComponent(appCode),
          decodeURIComponent(menuCode),
        );
        for (const roleCode of roleCodes)
          if (
            !found.roles.some(
              (r) =>
                r.roleCode === roleCode && r.departmentCode === departmentCode,
            )
          )
            found.roles.push({ roleCode, departmentCode });
        return ok(found);
      },
      removeRolesFromMenu: (appCode, menuCode, departmentCode, roleCodes) => {
        const found = menu(
          s,
          decodeURIComponent(appCode),
          decodeURIComponent(menuCode),
        );
        found.roles = found.roles.filter(
          (r) =>
            r.departmentCode !== departmentCode ||
            !roleCodes.includes(r.roleCode),
        );
        return ok(found);
      },
    },

    oauthClients: {
      listOAuthClients: () => ok(s.oauthClients),
      getOAuthClient: (id) => ok(oauth(s, id)),
      createOAuthClient: (request) => {
        if (s.oauthClients.some((c) => c.clientId === request.clientId))
          fail(
            409,
            `Já existe um cliente com o identificador ${request.clientId}.`,
          );
        const created = toOAuthClient(s, request);
        s.oauthClients.push(created);
        // The raw secret goes out once, like the API; the store keeps none.
        return ok({ ...created, clientSecret: secret() });
      },
      updateOAuthClient: (id, request) => {
        const updated = toOAuthClient(s, request, oauth(s, id));
        s.oauthClients = s.oauthClients.map((c) => (c.id === id ? updated : c));
        return ok(updated);
      },
      rotateOAuthClientSecret: (id) => {
        const found = oauth(s, id);
        found.updatedAt = new Date().toISOString();
        return ok({ ...found, clientSecret: secret() });
      },
      deleteOAuthClient: (id) => {
        oauth(s, id);
        s.oauthClients = s.oauthClients.filter((c) => c.id !== id);
        return ok(undefined);
      },
    },

    serviceAccounts: {
      listServiceAccounts: () => ok(s.serviceAccounts),
      getServiceAccount: (id) => ok(account(s, id)),
      createServiceAccount: (request) => {
        const created = toServiceAccount(s, request);
        s.serviceAccounts.push(created);
        return ok(created);
      },
      updateServiceAccount: (id, request) => {
        const updated = toServiceAccount(s, request, account(s, id));
        s.serviceAccounts = s.serviceAccounts.map((a) =>
          a.id === id ? updated : a,
        );
        return ok(updated);
      },
      deleteServiceAccount: (id) => {
        account(s, id);
        s.serviceAccounts = s.serviceAccounts.filter((a) => a.id !== id);
        return ok(undefined);
      },
    },

    adminSessions: {
      getUserSession: (username) => ok(must(s.sessions[username], "Sessão")),
      killSession: (sessionId, { reason, killedBy }) => {
        const found = must(
          Object.values(s.sessions).find((x) => x.sessionId === sessionId),
          "Sessão",
        );
        Object.assign(found, {
          status: SessionStatus.REVOKED,
          endedAt: new Date().toISOString(),
          closedReason: reason,
          closedBy: killedBy,
        });
        return ok(undefined);
      },
    },

    authAudit: {
      listAuditLogs: (filters = {}) =>
        ok(
          page(
            newest(
              s.auditLogs.filter(
                (l) =>
                  (!filters.userId || l.userId === filters.userId) &&
                  (!filters.eventType || l.eventType === filters.eventType) &&
                  (!filters.category || l.category === filters.category) &&
                  inRange(l.timestamp, filters.startDate, filters.endDate),
              ),
            ),
            filters,
          ),
        ),
    },

    auditReports: {
      getAccessReport: (filters) =>
        ok(
          page(
            newest(
              s.accessReport.filter(
                (r) =>
                  inRange(r.timestamp, filters.startDate, filters.endDate) &&
                  like(r.username, filters.username) &&
                  like(r.module, filters.module) &&
                  like(r.role, filters.role) &&
                  (!filters.status || r.status === filters.status),
              ),
            ),
            filters,
          ),
        ),
      getSettingsReport: (filters) =>
        ok(
          page(
            newest(
              s.settingsReport.filter(
                (r) =>
                  inRange(r.timestamp, filters.startDate, filters.endDate) &&
                  like(r.performedBy, filters.performedBy) &&
                  like(r.entityName, filters.entityName) &&
                  (!filters.area || r.area === filters.area) &&
                  (!filters.entityType ||
                    r.entityType === filters.entityType) &&
                  (!filters.operation || r.operation === filters.operation),
              ),
            ),
            filters,
          ),
        ),
    },

    globalConfiguration: {
      // 404 until something is saved: the API's answer for "never customised".
      getGlobalConfiguration: (type) =>
        ok(must(s.globalConfig.get(type), "Configuração")),
      setGlobalConfiguration: (config) => {
        s.globalConfig.set(config.type, config);
        return ok(config);
      },
    },

    files: {
      // The upload becomes a data URL, so the image shows without storage.
      uploadPublicFile: async (file, _options, contentType) => {
        const bytes = Buffer.from(await file.arrayBuffer()).toString("base64");
        return ok(`data:${contentType ?? file.type};base64,${bytes}`);
      },
      getFileUrl: (path) =>
        ok({ url: path, expiration: new Date(Date.now() + 3_600_000) }),
    },
  };
}

/** The fake, typed as the SDK client so actions use it unchanged. */
export function previewAccessClient(): AccessManagementClient {
  return createClient() as unknown as AccessManagementClient;
}
