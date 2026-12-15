import "server-only";

import {
  type AccessReportRowDTO,
  type ApplicationDTO,
  ApplicationType,
  type AuditLogDTO,
  AuditStatus,
  type DepartmentDTO,
  DepartmentStatus,
  IdentifierType,
  type IGRPUserDTO,
  type InvitationDTO,
  InvitationStatus,
  type MenuEntryDTO,
  MenuType,
  type OAuthClientDTO,
  type PermissionDTO,
  type ResourceDTO,
  ResourceType,
  type RoleDTO,
  type ServiceAccountDTO,
  type SessionResponseDTO,
  SessionStatus,
  SettingsArea,
  SettingsEntityType,
  SettingsOperation,
  type SettingsReportRowDTO,
  Status,
} from "@igrp/platform-access-management-client-ts";

/*
 * Sample data for preview mode (IGRP_PREVIEW_MODE=true / AUTH_PROVIDER=none).
 * Every person, organisation and address here is fictional: the domain is
 * `.test` (reserved) and the phone numbers use the 238 999 00xx range.
 * Server-only: read by the fake access client, never by a client component.
 */

const DAY = 86_400_000;
const iso = (msAgo: number, now: number) => new Date(now - msAgo).toISOString();

export const PREVIEW_DOMAIN = "exemplo.test";

// ── Departments: nested tree, one inactive ──────────────────────────────────

export const DEPARTMENTS: DepartmentDTO[] = [
  [
    "GAB",
    "Gabinete da Presidência",
    "Coordenação geral e despacho",
    undefined,
    "Landmark",
  ],
  [
    "DAF",
    "Direção Administrativa e Financeira",
    "Gestão administrativa, financeira e de pessoal",
    "GAB",
    "Wallet",
  ],
  [
    "DAF_RH",
    "Recursos Humanos",
    "Recrutamento, cadastro e férias",
    "DAF",
    "Users",
  ],
  [
    "DAF_CONT",
    "Contabilidade e Tesouraria",
    "Faturação, pagamentos e tesouraria",
    "DAF",
    "Calculator",
  ],
  [
    "DSI",
    "Direção de Sistemas de Informação",
    "Plataformas, segurança e suporte",
    "GAB",
    "Server",
  ],
  [
    "DSI_INFRA",
    "Infraestrutura e Redes",
    "Servidores, redes e postos de trabalho",
    "DSI",
    "Network",
  ],
  [
    "DSI_DEV",
    "Desenvolvimento de Software",
    "Aplicações internas e integrações",
    "DSI",
    "Code",
  ],
  [
    "DJUR",
    "Assessoria Jurídica",
    "Pareceres e contencioso (em reestruturação)",
    "GAB",
    "Scale",
  ],
  [
    "ATEND",
    "Atendimento ao Cidadão",
    "Balcão único e linha de apoio",
    undefined,
    "Headset",
  ],
].map(([code, name, description, parentCode, icon], i) => ({
  id: i + 1,
  code: code as string,
  name: name as string,
  description: description as string,
  parentCode: parentCode as string | undefined,
  icon: icon as string,
  status: code === "DJUR" ? DepartmentStatus.INACTIVE : DepartmentStatus.ACTIVE,
}));

// ── Permissions per department: [assigned, available to add] ────────────────

const PERMISSION_NAMES: Record<string, [string[], string[]]> = {
  GAB: [
    ["gab.despachos.ver", "gab.despachos.assinar", "gab.agenda.gerir"],
    ["gab.relatorios.exportar"],
  ],
  DAF: [
    ["daf.relatorios.ver", "daf.orcamento.aprovar"],
    ["daf.fornecedores.gerir"],
  ],
  DAF_RH: [
    ["rh.funcionarios.ver", "rh.funcionarios.editar", "rh.ferias.aprovar"],
    ["rh.salarios.ver"],
  ],
  DAF_CONT: [
    ["contab.faturas.ver", "contab.pagamentos.aprovar"],
    ["contab.reconciliacao.executar"],
  ],
  DSI: [
    [
      "igrp.users.list",
      "igrp.users.view",
      "igrp.applications.list",
      "igrp.applications.view",
      "igrp.applications.customize",
      "igrp.departments.list",
      "igrp.client.list",
      "igrp.client.view",
      "igrp.client.create",
      "igrp.client.update",
      "igrp.client.delete",
      "igrp.audit.view",
    ],
    ["igrp.audit.export", "igrp.sessions.kill"],
  ],
  DSI_INFRA: [
    ["infra.servidores.ver", "infra.backups.restaurar"],
    ["infra.firewall.gerir"],
  ],
  DSI_DEV: [["dev.deploy.executar", "dev.logs.ver"], []],
  DJUR: [["jur.pareceres.ver"], []],
  ATEND: [
    ["atend.pedidos.ver", "atend.pedidos.registar", "atend.agenda.gerir"],
    ["atend.reclamacoes.tratar"],
  ],
};

const PERMISSION_DESCRIPTIONS: Record<string, string> = {
  ver: "Consultar",
  list: "Listar",
  view: "Ver detalhe",
  editar: "Editar",
  gerir: "Gerir",
  aprovar: "Aprovar",
  assinar: "Assinar",
  exportar: "Exportar",
  export: "Exportar",
  executar: "Executar",
  registar: "Registar",
  restaurar: "Restaurar",
  tratar: "Tratar",
  create: "Criar",
  update: "Alterar",
  delete: "Eliminar",
  customize: "Personalizar",
  kill: "Terminar",
};

let permissionId = 0;
function permission(name: string, departmentCode: string): PermissionDTO {
  permissionId += 1;
  const [, subject = "", verb = ""] = name.split(".").slice(-3);
  return {
    id: permissionId,
    name,
    description: `${PERMISSION_DESCRIPTIONS[verb] ?? "Aceder"} ${subject.replace(/-/g, " ")}`,
    status: name === "jur.pareceres.ver" ? Status.INACTIVE : Status.ACTIVE,
    departmentCode,
  };
}

export const DEPARTMENT_PERMISSIONS: Record<string, PermissionDTO[]> = {};
export const AVAILABLE_PERMISSIONS: Record<string, PermissionDTO[]> = {};
for (const [dept, [assigned, available]] of Object.entries(PERMISSION_NAMES)) {
  DEPARTMENT_PERMISSIONS[dept] = assigned.map((n) => permission(n, dept));
  AVAILABLE_PERMISSIONS[dept] = available.map((n) => permission(n, dept));
}

// ── Roles: hierarchy per department, one inactive ───────────────────────────

const ROLE_ROWS: [string, string, string, string, string | null, string[]][] = [
  // code, department, name, description, parent, permissions
  [
    "GAB_PRESIDENTE",
    "GAB",
    "Presidente",
    "Despacho e decisão final",
    null,
    ["gab.despachos.ver", "gab.despachos.assinar", "gab.agenda.gerir"],
  ],
  [
    "GAB_ASSESSOR",
    "GAB",
    "Assessor",
    "Apoio técnico ao gabinete",
    "GAB_PRESIDENTE",
    ["gab.despachos.ver", "gab.agenda.gerir"],
  ],
  [
    "GAB_SECRETARIA",
    "GAB",
    "Secretariado",
    "Agenda e expediente",
    "GAB_ASSESSOR",
    ["gab.agenda.gerir"],
  ],
  [
    "DAF_DIRETOR",
    "DAF",
    "Diretor",
    "Direção administrativa e financeira",
    null,
    ["daf.relatorios.ver", "daf.orcamento.aprovar"],
  ],
  [
    "DAF_TECNICO",
    "DAF",
    "Técnico administrativo",
    "Expediente e relatórios",
    "DAF_DIRETOR",
    ["daf.relatorios.ver"],
  ],
  [
    "DAF_RH_GESTOR",
    "DAF_RH",
    "Gestor de RH",
    "Gestão de pessoal",
    null,
    ["rh.funcionarios.ver", "rh.funcionarios.editar", "rh.ferias.aprovar"],
  ],
  [
    "DAF_RH_TECNICO",
    "DAF_RH",
    "Técnico de RH",
    "Cadastro de funcionários",
    "DAF_RH_GESTOR",
    ["rh.funcionarios.ver"],
  ],
  [
    "DAF_CONT_TESOUREIRO",
    "DAF_CONT",
    "Tesoureiro",
    "Aprovação de pagamentos",
    null,
    ["contab.faturas.ver", "contab.pagamentos.aprovar"],
  ],
  [
    "DAF_CONT_TECNICO",
    "DAF_CONT",
    "Técnico de contabilidade",
    "Lançamentos e faturas",
    "DAF_CONT_TESOUREIRO",
    ["contab.faturas.ver"],
  ],
  [
    "DSI_ADMIN",
    "DSI",
    "Administrador de sistemas",
    "Acesso total à plataforma",
    null,
    PERMISSION_NAMES.DSI[0],
  ],
  [
    "DSI_TECNICO",
    "DSI",
    "Técnico de suporte",
    "Gestão de utilizadores e aplicações",
    "DSI_ADMIN",
    [
      "igrp.users.list",
      "igrp.users.view",
      "igrp.applications.list",
      "igrp.applications.view",
      "igrp.departments.list",
    ],
  ],
  [
    "DSI_CONSULTA",
    "DSI",
    "Consulta",
    "Leitura das configurações",
    "DSI_TECNICO",
    ["igrp.users.list", "igrp.applications.list"],
  ],
  [
    "DSI_AUDITOR",
    "DSI",
    "Auditor (descontinuado)",
    "Substituído pelo perfil Consulta",
    "DSI_ADMIN",
    ["igrp.audit.view"],
  ],
  [
    "DSI_INFRA_ADMIN",
    "DSI_INFRA",
    "Administrador de infraestrutura",
    "Servidores e cópias de segurança",
    null,
    ["infra.servidores.ver", "infra.backups.restaurar"],
  ],
  [
    "DSI_DEV_LIDER",
    "DSI_DEV",
    "Líder técnico",
    "Publicação e revisão",
    null,
    ["dev.deploy.executar", "dev.logs.ver"],
  ],
  [
    "DSI_DEV_PROG",
    "DSI_DEV",
    "Programador",
    "Desenvolvimento e diagnóstico",
    "DSI_DEV_LIDER",
    ["dev.logs.ver"],
  ],
  [
    "DJUR_JURISTA",
    "DJUR",
    "Jurista",
    "Elaboração de pareceres",
    null,
    ["jur.pareceres.ver"],
  ],
  [
    "ATEND_SUPERVISOR",
    "ATEND",
    "Supervisor de atendimento",
    "Coordenação do balcão",
    null,
    ["atend.pedidos.ver", "atend.pedidos.registar", "atend.agenda.gerir"],
  ],
  [
    "ATEND_OPERADOR",
    "ATEND",
    "Operador de balcão",
    "Registo de pedidos",
    "ATEND_SUPERVISOR",
    ["atend.pedidos.ver", "atend.pedidos.registar"],
  ],
];

export const ROLES: RoleDTO[] = ROLE_ROWS.map(
  ([code, departmentCode, name, description, parentCode, permissions], i) => ({
    id: i + 1,
    code,
    name,
    description,
    departmentCode,
    parentCode,
    status: code === "DSI_AUDITOR" ? Status.INACTIVE : Status.ACTIVE,
    permissions: [...permissions],
  }),
);

// ── Applications: one inactive, internal and external ───────────────────────

const APP_ROWS: [string, string, string, ApplicationType, string | null][] = [
  [
    "APP_CENTER",
    "Centro de Aplicações",
    "Acesso unificado às aplicações e à administração da plataforma",
    ApplicationType.INTERNAL,
    null,
  ],
  [
    "GESTAO_PROCESSOS",
    "Gestão de Processos",
    "Tramitação de processos e pedidos internos",
    ApplicationType.INTERNAL,
    null,
  ],
  [
    "PORTAL_CIDADAO",
    "Portal do Cidadão",
    "Serviços online para cidadãos e empresas",
    ApplicationType.EXTERNAL,
    `https://portal.${PREVIEW_DOMAIN}`,
  ],
  [
    "RH_ONLINE",
    "Recursos Humanos Online",
    "Cadastro, férias e assiduidade",
    ApplicationType.INTERNAL,
    null,
  ],
  [
    "CONTABILIDADE",
    "Contabilidade Pública",
    "Orçamento, faturação e pagamentos",
    ApplicationType.INTERNAL,
    null,
  ],
  [
    "AGENDA_ATEND",
    "Agendamento de Atendimento",
    "Marcações para o balcão único",
    ApplicationType.EXTERNAL,
    `https://agenda.${PREVIEW_DOMAIN}`,
  ],
  [
    "ARQUIVO_DIGITAL",
    "Arquivo Digital",
    "Arquivo documental (substituído pela Gestão de Processos)",
    ApplicationType.INTERNAL,
    null,
  ],
  [
    "NOTIFICACOES",
    "Central de Notificações",
    "Envio de avisos por correio eletrónico e SMS",
    ApplicationType.INTERNAL,
    null,
  ],
  [
    "INVENTARIO",
    "Gestão de Inventário",
    "Equipamentos, licenças e manutenção",
    ApplicationType.INTERNAL,
    null,
  ],
  [
    "INTRANET",
    "Intranet",
    "Notícias e documentos internos",
    ApplicationType.EXTERNAL,
    `https://intranet.${PREVIEW_DOMAIN}`,
  ],
];

export function seedApplications(now: number): ApplicationDTO[] {
  return APP_ROWS.map(([code, name, description, type, url], i) => ({
    id: i + 1,
    code,
    name,
    description,
    type,
    url,
    slug: code.toLowerCase().replace(/_/g, "-"),
    status: code === "ARQUIVO_DIGITAL" ? Status.INACTIVE : Status.ACTIVE,
    owner: "marta.fontes",
    picture: null,
    departments: [],
    createdBy: "marta.fontes",
    createdDate: iso((400 - i * 30) * DAY, now),
    lastModifiedBy: "rui.monteiro",
    lastModifiedDate: iso((20 - i) * DAY, now),
  }));
}

export const DEPARTMENT_APPLICATIONS: Record<string, string[]> = {
  GAB: ["APP_CENTER", "GESTAO_PROCESSOS", "INTRANET", "NOTIFICACOES"],
  DAF: ["APP_CENTER", "GESTAO_PROCESSOS", "CONTABILIDADE"],
  DAF_RH: ["APP_CENTER", "RH_ONLINE", "INTRANET"],
  DAF_CONT: ["APP_CENTER", "CONTABILIDADE"],
  DSI: [
    "APP_CENTER",
    "GESTAO_PROCESSOS",
    "NOTIFICACOES",
    "INVENTARIO",
    "ARQUIVO_DIGITAL",
    "INTRANET",
  ],
  DSI_INFRA: ["APP_CENTER", "INVENTARIO"],
  DSI_DEV: ["APP_CENTER", "GESTAO_PROCESSOS"],
  DJUR: [],
  ATEND: ["APP_CENTER", "PORTAL_CIDADAO", "AGENDA_ATEND"],
};

// ── Menus: folders, pages and external links ────────────────────────────────

type MenuRow = [string, string, MenuType, string, string | null, string | null];
// code, name, type, icon, parent, slug-or-url

const MENU_ROWS: Record<string, MenuRow[]> = {
  APP_CENTER: [
    ["AC_INICIO", "Início", MenuType.MENU_PAGE, "House", null, "inicio"],
    ["AC_DEFINICOES", "Definições", MenuType.FOLDER, "Settings", null, null],
    [
      "AC_UTILIZADORES",
      "Utilizadores",
      MenuType.MENU_PAGE,
      "Users",
      "AC_DEFINICOES",
      "settings-users",
    ],
    [
      "AC_APLICACOES",
      "Aplicações",
      MenuType.MENU_PAGE,
      "LayoutGrid",
      "AC_DEFINICOES",
      "settings-applications",
    ],
    [
      "AC_DEPARTAMENTOS",
      "Departamentos",
      MenuType.MENU_PAGE,
      "Building2",
      "AC_DEFINICOES",
      "settings-departments",
    ],
    [
      "AC_AUDITORIA",
      "Auditoria",
      MenuType.MENU_PAGE,
      "ShieldCheck",
      "AC_DEFINICOES",
      "settings-audit",
    ],
    [
      "AC_AJUDA",
      "Centro de ajuda",
      MenuType.EXTERNAL_PAGE,
      "LifeBuoy",
      null,
      `https://ajuda.${PREVIEW_DOMAIN}`,
    ],
  ],
  GESTAO_PROCESSOS: [
    [
      "GP_PAINEL",
      "Painel",
      MenuType.MENU_PAGE,
      "LayoutDashboard",
      null,
      "painel",
    ],
    ["GP_PROCESSOS", "Processos", MenuType.FOLDER, "Folder", null, null],
    [
      "GP_NOVO",
      "Novo processo",
      MenuType.MENU_PAGE,
      "FilePlus",
      "GP_PROCESSOS",
      "processos-novo",
    ],
    [
      "GP_CAIXA",
      "Caixa de entrada",
      MenuType.MENU_PAGE,
      "Inbox",
      "GP_PROCESSOS",
      "processos-caixa",
    ],
    [
      "GP_ARQUIVADOS",
      "Arquivados",
      MenuType.MENU_PAGE,
      "Archive",
      "GP_PROCESSOS",
      "processos-arquivados",
    ],
  ],
  RH_ONLINE: [
    [
      "RH_FUNCIONARIOS",
      "Funcionários",
      MenuType.MENU_PAGE,
      "Users",
      null,
      "funcionarios",
    ],
    ["RH_FERIAS", "Férias", MenuType.MENU_PAGE, "CalendarDays", null, "ferias"],
    ["RH_RELATORIOS", "Relatórios", MenuType.GROUP, "ChartBar", null, null],
  ],
  CONTABILIDADE: [
    ["CT_FATURAS", "Faturas", MenuType.MENU_PAGE, "Receipt", null, "faturas"],
    [
      "CT_PAGAMENTOS",
      "Pagamentos",
      MenuType.MENU_PAGE,
      "Banknote",
      null,
      "pagamentos",
    ],
  ],
  PORTAL_CIDADAO: [
    [
      "PC_PEDIDOS",
      "Pedidos online",
      MenuType.MENU_PAGE,
      "FileText",
      null,
      "pedidos",
    ],
    [
      "PC_PORTAL",
      "Abrir portal",
      MenuType.EXTERNAL_PAGE,
      "ExternalLink",
      null,
      `https://portal.${PREVIEW_DOMAIN}`,
    ],
  ],
};

export function seedMenus(now: number): MenuEntryDTO[] {
  let id = 0;
  return Object.entries(MENU_ROWS).flatMap(([applicationCode, rows]) =>
    rows.map(([code, name, type, icon, parentCode, target], position) => {
      id += 1;
      const external = type === MenuType.EXTERNAL_PAGE;
      return {
        id,
        code,
        name,
        type,
        icon,
        position: position + 1,
        status: code === "GP_ARQUIVADOS" ? Status.INACTIVE : Status.ACTIVE,
        target: external ? "_blank" : "_self",
        url: external ? target : null,
        pageSlug: type === MenuType.MENU_PAGE ? target : null,
        parentCode,
        applicationCode,
        roles:
          applicationCode === "APP_CENTER"
            ? [{ roleCode: "DSI_ADMIN", departmentCode: "DSI" }]
            : [],
        createdBy: "marta.fontes",
        createdDate: iso(200 * DAY, now),
      };
    }),
  );
}

/** `${appCode}|${departmentCode}` → menu codes assigned to the department. */
export const DEPARTMENT_MENUS: Record<string, string[]> = {
  "APP_CENTER|DSI": MENU_ROWS.APP_CENTER.map(([code]) => code),
  "APP_CENTER|GAB": ["AC_INICIO", "AC_AJUDA"],
  "GESTAO_PROCESSOS|DSI": ["GP_PAINEL", "GP_PROCESSOS", "GP_CAIXA"],
  "GESTAO_PROCESSOS|GAB": ["GP_PAINEL", "GP_PROCESSOS", "GP_NOVO", "GP_CAIXA"],
  "RH_ONLINE|DAF_RH": ["RH_FUNCIONARIOS", "RH_FERIAS"],
};

// ── Resources per department: [assigned, available] ─────────────────────────

function resource(
  id: number,
  name: string,
  description: string,
  type: ResourceType,
  app: string,
  permissions: string[],
): ResourceDTO {
  return {
    id,
    name,
    description,
    type,
    status: Status.ACTIVE,
    applications: [app],
    permissions,
  };
}

export const DEPARTMENT_RESOURCES: Record<string, ResourceDTO[]> = {
  DSI: [
    resource(
      1,
      "api-utilizadores",
      "API de gestão de utilizadores",
      ResourceType.API,
      "APP_CENTER",
      ["igrp.users.list", "igrp.users.view"],
    ),
    resource(
      2,
      "api-aplicacoes",
      "API de aplicações e menus",
      ResourceType.API,
      "APP_CENTER",
      ["igrp.applications.list"],
    ),
    resource(
      3,
      "ecra-auditoria",
      "Ecrã de relatórios de auditoria",
      ResourceType.UI,
      "APP_CENTER",
      ["igrp.audit.view"],
    ),
  ],
  DAF_RH: [
    resource(
      4,
      "api-funcionarios",
      "API do cadastro de funcionários",
      ResourceType.API,
      "RH_ONLINE",
      ["rh.funcionarios.ver"],
    ),
    resource(5, "ecra-ferias", "Mapa de férias", ResourceType.UI, "RH_ONLINE", [
      "rh.ferias.aprovar",
    ]),
  ],
  ATEND: [
    resource(
      6,
      "api-pedidos",
      "API de pedidos do balcão",
      ResourceType.API,
      "PORTAL_CIDADAO",
      ["atend.pedidos.ver"],
    ),
    resource(
      7,
      "ecra-agenda",
      "Agenda de marcações",
      ResourceType.UI,
      "AGENDA_ATEND",
      ["atend.agenda.gerir"],
    ),
  ],
};

export const AVAILABLE_RESOURCES: Record<string, ResourceDTO[]> = {
  DSI: [
    resource(
      8,
      "api-sessoes",
      "API de sessões ativas",
      ResourceType.API,
      "APP_CENTER",
      [],
    ),
    resource(
      9,
      "api-ficheiros",
      "API de ficheiros públicos",
      ResourceType.API,
      "APP_CENTER",
      [],
    ),
  ],
  DAF_RH: [
    resource(
      10,
      "api-salarios",
      "API de processamento salarial",
      ResourceType.API,
      "RH_ONLINE",
      [],
    ),
  ],
  ATEND: [
    resource(
      11,
      "ecra-reclamacoes",
      "Livro de reclamações",
      ResourceType.UI,
      "PORTAL_CIDADAO",
      [],
    ),
  ],
};

// ── Users: 14 people, one inactive; the first is the signed-in user ─────────

const USER_ROWS: [string, string, string[]][] = [
  // name, username, roles as "DEPT:ROLE"
  [
    "Marta Delgado Fontes",
    "marta.fontes",
    ["DSI:DSI_ADMIN", "GAB:GAB_ASSESSOR"],
  ],
  ["Rui Tavares Monteiro", "rui.monteiro", ["DSI:DSI_TECNICO"]],
  ["Inês Carvalho Semedo", "ines.semedo", ["DAF_RH:DAF_RH_GESTOR"]],
  ["Nuno Brito Lopes", "nuno.lopes", ["DAF_CONT:DAF_CONT_TECNICO"]],
  ["Sofia Almeida Ramos", "sofia.ramos", ["ATEND:ATEND_OPERADOR"]],
  ["Tiago Mendes Furtado", "tiago.furtado", ["DSI_DEV:DSI_DEV_PROG"]],
  ["Carla Pires Andrade", "carla.andrade", ["GAB:GAB_SECRETARIA"]],
  ["Hugo Correia Duarte", "hugo.duarte", ["DSI_INFRA:DSI_INFRA_ADMIN"]],
  ["Beatriz Moreira Neves", "beatriz.neves", ["ATEND:ATEND_SUPERVISOR"]],
  [
    "Paulo Rocha Gomes",
    "paulo.gomes",
    ["DAF:DAF_DIRETOR", "DAF_CONT:DAF_CONT_TESOUREIRO"],
  ],
  ["Joana Freitas Lima", "joana.lima", ["DSI:DSI_CONSULTA"]],
  ["André Sousa Barros", "andre.barros", ["DAF_CONT:DAF_CONT_TECNICO"]],
  ["Filipa Gonçalves Reis", "filipa.reis", ["ATEND:ATEND_OPERADOR"]],
  ["Vasco Teixeira Cabral", "vasco.cabral", ["DJUR:DJUR_JURISTA"]],
];

const userId = (n: number) =>
  `5f3c9a10-0000-4000-8000-${String(n + 1).padStart(12, "0")}`;

export const INACTIVE_USERNAME = "hugo.duarte";

export const USERS: IGRPUserDTO[] = USER_ROWS.map(([name, username], i) => ({
  id: userId(i),
  name,
  username,
  email: `${username}@${PREVIEW_DOMAIN}`,
  status: username === INACTIVE_USERNAME ? Status.INACTIVE : Status.ACTIVE,
  nic: `${1980 + i}0${(i % 9) + 1}1500${String(i).padStart(3, "0")}`,
  phoneNumber: `+238999${String(i + 1).padStart(4, "0")}`,
  emailVerified: i !== 13,
  metadata:
    i === 0
      ? { locale: "pt", cargo: "Diretora de Sistemas", extensao: "2104" }
      : { cargo: "Técnico superior" },
}));

export const CURRENT_USER_ID = USERS[0].id;

/** userId → role assignments. */
export const USER_ROLES: Record<
  string,
  { departmentCode: string; roleCode: string }[]
> = Object.fromEntries(
  USER_ROWS.map(([, , roles], i) => [
    userId(i),
    roles.map((r) => {
      const [departmentCode, roleCode] = r.split(":");
      return { departmentCode, roleCode };
    }),
  ]),
);

export const FAVORITE_APPS = ["APP_CENTER", "GESTAO_PROCESSOS"];
export const RECENT_APPS: [string, number][] = [
  // code, hours ago
  ["APP_CENTER", 1],
  ["NOTIFICACOES", 5],
  ["GESTAO_PROCESSOS", 26],
  ["INVENTARIO", 72],
];

// ── Invitations: pending, expired, accepted, rejected, canceled ─────────────

export function seedInvitations(now: number): InvitationDTO[] {
  const rows: [string, InvitationStatus, number, string, string[]][] = [
    // email, status, days ago, department, roles
    ["lucia.vieira", InvitationStatus.PENDING, 2, "ATEND", ["ATEND_OPERADOR"]],
    [
      "mario.santos",
      InvitationStatus.PENDING,
      12,
      "DAF_RH",
      ["DAF_RH_TECNICO"],
    ],
    [
      "teresa.coelho",
      InvitationStatus.ACCEPTED,
      30,
      "DSI_DEV",
      ["DSI_DEV_PROG"],
    ],
    [
      "ricardo.matos",
      InvitationStatus.REJECTED,
      45,
      "DAF_CONT",
      ["DAF_CONT_TECNICO"],
    ],
    ["helena.costa", InvitationStatus.CANCELED, 60, "GAB", ["GAB_SECRETARIA"]],
  ];
  return rows.map(([local, status, daysAgo, dept, roles], i) => ({
    id: 101 + i,
    identifierType: IdentifierType.EMAIL,
    identifierValue: `${local}@${PREVIEW_DOMAIN}`,
    status,
    invitationDate: iso(daysAgo * DAY, now),
    // Seven-day validity: the 12-day-old pending invitation has expired.
    expiry: iso((daysAgo - 7) * DAY, now),
    invitedBy: "marta.fontes",
    invitationUrl: `/invite/preview-token-${101 + i}`,
    department: {
      code: dept,
      description: DEPARTMENTS.find((d) => d.code === dept)?.name ?? dept,
    },
    roles: roles.map((code) => ({
      code,
      description: ROLES.find((r) => r.code === code)?.name ?? code,
    })),
  }));
}

// ── OAuth clients and service accounts ──────────────────────────────────────

const WEB = ["authorization_code", "refresh_token"];
const MACHINE = ["client_credentials"];

export function seedOAuthClients(now: number): OAuthClientDTO[] {
  const rows: [string, string, string, string, string[], boolean, number][] = [
    // id suffix, clientId, name, app, grants, active, days since secret
    [
      "01",
      "app-center-web",
      "Centro de Aplicações (web)",
      "APP_CENTER",
      WEB,
      true,
      40,
    ],
    [
      "02",
      "portal-cidadao-web",
      "Portal do Cidadão (web)",
      "PORTAL_CIDADAO",
      WEB,
      true,
      90,
    ],
    ["03", "rh-online-web", "RH Online (web)", "RH_ONLINE", WEB, false, 210],
    ["04", "sync-rh-batch", "Sincronização RH", "RH_ONLINE", MACHINE, true, 30],
    [
      "05",
      "notificacoes-worker",
      "Worker de notificações",
      "NOTIFICACOES",
      MACHINE,
      false,
      120,
    ],
    [
      "06",
      "integracao-contabilidade",
      "Integração Contabilidade",
      "CONTABILIDADE",
      MACHINE,
      true,
      410,
    ],
    [
      "07",
      "relatorios-export",
      "Exportação de relatórios",
      "APP_CENTER",
      MACHINE,
      true,
      15,
    ],
  ];
  return rows.map(([n, clientId, clientName, app, grants, active, days], i) => {
    const web = grants === WEB;
    return {
      id: `c0ffee00-0000-4000-8000-0000000000${n}`,
      clientId,
      clientName,
      description:
        days > 365
          ? "Segredo expirado: gerado há mais de um ano, gere um novo."
          : `Cliente ${web ? "da aplicação" : "de integração"} ${clientName}`,
      active,
      requirePkce: web,
      applicationId: APP_ROWS.findIndex(([code]) => code === app) + 1,
      applicationCode: app,
      accessTokenTtl: web ? 900 : 3600,
      refreshTokenTtl: web ? 86_400 : 0,
      authorizationCodeTtl: 300,
      scopes: web ? ["openid", "profile", "email"] : ["api.read", "api.write"],
      redirectUris: web
        ? [
            `https://${clientId.replace(/-web$/, "")}.${PREVIEW_DOMAIN}/api/auth/callback/igrp`,
          ]
        : [],
      postLogoutRedirectUris: web
        ? [`https://${clientId.replace(/-web$/, "")}.${PREVIEW_DOMAIN}`]
        : [],
      grantTypes: [...grants],
      createdAt: iso((days + 30 + i) * DAY, now),
      updatedAt: iso(days * DAY, now),
    };
  });
}

export function seedServiceAccounts(now: number): ServiceAccountDTO[] {
  const rows: [string, string, string, string, boolean, string[], string[]][] =
    [
      // id suffix, name, description, oauth id suffix, active, roles, direct permissions
      [
        "01",
        "Sincronização RH",
        "Importa o cadastro de funcionários todas as noites",
        "04",
        true,
        ["DAF_RH_TECNICO"],
        ["rh.funcionarios.ver"],
      ],
      [
        "02",
        "Worker de notificações",
        "Envia avisos por correio eletrónico (desativado)",
        "05",
        false,
        ["DSI_TECNICO"],
        [],
      ],
      [
        "03",
        "Exportação de relatórios",
        "Gera os relatórios mensais de auditoria",
        "07",
        true,
        ["DSI_CONSULTA", "DAF_TECNICO"],
        ["igrp.audit.view"],
      ],
    ];
  const allPermissions = Object.values(DEPARTMENT_PERMISSIONS).flat();
  return rows.map(
    ([n, name, description, client, active, roles, perms], i) => ({
      id: `5e4a1ce0-0000-4000-8000-0000000000${n}`,
      name,
      description,
      active,
      oauthClientId: `c0ffee00-0000-4000-8000-0000000000${client}`,
      clientId: "",
      roles: roles.map((code) => {
        const role = ROLES.find((r) => r.code === code) as RoleDTO;
        return { id: role.id, code, departmentCode: role.departmentCode };
      }),
      permissions: perms.map((p) => {
        const found = allPermissions.find((x) => x.name === p) as PermissionDTO;
        return { id: found.id, name: p };
      }),
      createdAt: iso((100 - i * 20) * DAY, now),
      updatedAt: iso((10 - i) * DAY, now),
    }),
  );
}

// ── Sessions (by username) ──────────────────────────────────────────────────

export function seedSessions(now: number): Record<string, SessionResponseDTO> {
  const rows: [string, SessionStatus, number, string][] = [
    ["marta.fontes", SessionStatus.ACTIVE, 0.05, "10.20.1.15"],
    ["rui.monteiro", SessionStatus.ACTIVE, 0.4, "10.20.1.42"],
    ["ines.semedo", SessionStatus.EXPIRED, 3, "10.20.3.8"],
    ["sofia.ramos", SessionStatus.ACTIVE, 1.2, "10.20.7.31"],
    ["paulo.gomes", SessionStatus.CLOSED, 26, "10.20.2.5"],
  ];
  return Object.fromEntries(
    rows.map(([username, status, hoursAgo, ip], i) => {
      const user = USERS.find((u) => u.username === username) as IGRPUserDTO;
      const roles = USER_ROLES[user.id];
      const started = now - hoursAgo * 3_600_000;
      return [
        username,
        {
          sessionId: `sess-${String(i + 1).padStart(4, "0")}`,
          status,
          startedAt: new Date(started).toISOString(),
          lastSeenAt: new Date(started + 600_000).toISOString(),
          expiresAt: new Date(started + 8 * 3_600_000).toISOString(),
          endedAt:
            status === SessionStatus.ACTIVE
              ? undefined
              : new Date(started + 3_600_000).toISOString(),
          closedReason: status === SessionStatus.CLOSED ? "Logout" : undefined,
          clientIp: ip,
          deviceId: "Firefox 133 · Windows 11",
          userProfile: user,
          currentActiveRole: roles[0],
          roles,
          departments: roles.map((r) => ({
            code: r.departmentCode,
            description:
              DEPARTMENTS.find((d) => d.code === r.departmentCode)?.name ?? "",
          })),
        },
      ];
    }),
  );
}

// ── Audit: per-user log and the two platform reports ────────────────────────

const EVENTS: [string, string][] = [
  ["LOGIN_SUCCESS", "AUTHENTICATION"],
  ["TOKEN_REFRESH", "SESSION"],
  ["LOGOUT", "AUTHENTICATION"],
  ["ROLE_CHANGED", "AUTHORIZATION"],
  ["LOGIN_FAILURE", "AUTHENTICATION"],
];

/** No entries for the inactive user, so the empty state can be seen. */
export function seedAuditLogs(now: number): AuditLogDTO[] {
  return USERS.filter((u) => u.username !== INACTIVE_USERNAME).flatMap(
    (user, u) =>
      Array.from({ length: u === 0 ? 32 : 6 + (u % 5) }, (_, i) => {
        const [eventType, category] = EVENTS[(i + u) % EVENTS.length];
        return {
          id: `log-${u}-${i}`,
          sequenceNumber: u * 100 + i,
          userId: user.id,
          username: user.username,
          sessionId: `sess-${String(u + 1).padStart(4, "0")}`,
          ipAddress: `10.20.${u + 1}.${10 + (i % 40)}`,
          userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/133.0",
          requestPath:
            eventType === "ROLE_CHANGED"
              ? "/api/users/me/active-role"
              : "/oauth2/token",
          eventType,
          category,
          decisionReason:
            eventType === "LOGIN_FAILURE"
              ? "Palavra-passe incorreta"
              : undefined,
          timestamp: iso(i * 7 * 3_600_000 + u * 600_000, now),
        };
      }),
  );
}

const MODULES = [
  "Centro de Aplicações",
  "Gestão de Processos",
  "RH Online",
  "Contabilidade Pública",
];
const ACTIONS = [
  "TOKEN_ISSUED",
  "SESSION_CREATED",
  "SESSION_EXPIRED",
  "SESSION_TERMINATED",
];

export function seedAccessReport(now: number): AccessReportRowDTO[] {
  return Array.from({ length: 64 }, (_, i) => {
    const user = USERS[i % USERS.length];
    const denied = i % 11 === 5;
    const unusual = i % 13 === 7;
    return {
      timestamp: iso(i * 4.5 * 3_600_000 + 900_000, now),
      username: user.username,
      role: USER_ROLES[user.id][0].roleCode,
      module: MODULES[i % MODULES.length],
      action: denied ? "ACCESS_DENIED" : ACTIONS[i % ACTIONS.length],
      ipAddress: unusual ? `197.149.${i}.23` : `10.20.${(i % 9) + 1}.${20 + i}`,
      status: denied
        ? AuditStatus.ACCESS_DENIED
        : unusual
          ? AuditStatus.UNUSUAL_IP
          : AuditStatus.SUCCESS,
    };
  });
}

export function seedSettingsReport(now: number): SettingsReportRowDTO[] {
  const rows: [
    SettingsArea,
    SettingsEntityType,
    SettingsOperation,
    string,
    string | null,
    string | null,
    string | null,
  ][] = [
    [
      SettingsArea.USERS,
      SettingsEntityType.USER,
      SettingsOperation.INVITE,
      `lucia.vieira@${PREVIEW_DOMAIN}`,
      "Atendimento ao Cidadão",
      null,
      null,
    ],
    [
      SettingsArea.USERS,
      SettingsEntityType.USER,
      SettingsOperation.DEACTIVATE,
      "hugo.duarte",
      null,
      "ACTIVE",
      "INACTIVE",
    ],
    [
      SettingsArea.ACCESS,
      SettingsEntityType.ROLE,
      SettingsOperation.EDIT,
      "DSI_AUDITOR",
      "Direção de Sistemas de Informação",
      "Auditor",
      "Auditor (descontinuado)",
    ],
    [
      SettingsArea.ACCESS,
      SettingsEntityType.PERMISSION,
      SettingsOperation.ASSIGN,
      "igrp.audit.view",
      "DSI_ADMIN",
      null,
      null,
    ],
    [
      SettingsArea.APPLICATIONS,
      SettingsEntityType.APPLICATION,
      SettingsOperation.DEACTIVATE,
      "ARQUIVO_DIGITAL",
      null,
      "ACTIVE",
      "INACTIVE",
    ],
    [
      SettingsArea.APPLICATIONS,
      SettingsEntityType.MENU,
      SettingsOperation.CREATE,
      "AC_AUDITORIA",
      "Centro de Aplicações",
      null,
      "Auditoria",
    ],
    [
      SettingsArea.ACCESS,
      SettingsEntityType.DEPARTMENT,
      SettingsOperation.EDIT,
      "DJUR",
      null,
      "ACTIVE",
      "INACTIVE",
    ],
    [
      SettingsArea.USERS,
      SettingsEntityType.USER,
      SettingsOperation.CANCEL_INVITE,
      `helena.costa@${PREVIEW_DOMAIN}`,
      "Gabinete da Presidência",
      null,
      null,
    ],
    [
      SettingsArea.ACCESS,
      SettingsEntityType.ROLE,
      SettingsOperation.CREATE,
      "ATEND_OPERADOR",
      "Atendimento ao Cidadão",
      null,
      "Operador de balcão",
    ],
    [
      SettingsArea.APPLICATIONS,
      SettingsEntityType.APPLICATION,
      SettingsOperation.ASSOCIATE,
      "INVENTARIO",
      "Infraestrutura e Redes",
      null,
      null,
    ],
  ];
  return Array.from({ length: 30 }, (_, i) => {
    const [
      area,
      entityType,
      operation,
      entityName,
      relatedEntity,
      previousValue,
      newValue,
    ] = rows[i % rows.length];
    return {
      timestamp: iso(i * 11 * 3_600_000 + 1_800_000, now),
      performedBy: i % 3 === 0 ? "rui.monteiro" : "marta.fontes",
      area,
      entityType,
      operation,
      entityName,
      relatedEntity,
      previousValue,
      newValue,
      ipAddress: `10.20.5.${30 + (i % 20)}`,
      status: i === 17 ? AuditStatus.ERROR : AuditStatus.SUCCESS,
    };
  });
}
