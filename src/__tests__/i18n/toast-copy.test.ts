import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";

import pt from "@/i18n/messages/pt.json";

type Translate = (key: string, values?: Record<string, unknown>) => string;

const t = createTranslator({
  locale: "pt",
  messages: pt,
}) as unknown as Translate;

function flat(o: object, p = ""): Record<string, string> {
  return Object.entries(o).reduce<Record<string, string>>((acc, [k, v]) => {
    if (typeof v === "object" && v !== null)
      Object.assign(acc, flat(v, `${p}${k}.`));
    else acc[`${p}${k}`] = String(v);
    return acc;
  }, {});
}

const ptFlat = flat(pt);

describe("toast copy (Toasts board)", () => {
  it("says what happened to the department", () => {
    expect(t("departments.form.toast.created")).toBe("Departamento criado");
    expect(t("departments.form.toast.updated")).toBe("Departamento atualizado");
  });

  it("names the failed action in error titles", () => {
    expect(t("departments.delete.toast.errorTitle")).toBe(
      "Não foi possível eliminar o departamento",
    );
    expect(t("applications.form.toasts.createError")).toBe(
      "Não foi possível criar a aplicação",
    );
  });

  it("uses the board text for upload and permission load errors", () => {
    expect(t("users.avatar.uploadNoPath")).toBe(
      "Não foi possível guardar a fotografia. Tente novamente.",
    );
    expect(t("applications.details.uploadErrorTitle")).toBe(
      "Não foi possível carregar a imagem. Tente novamente.",
    );
    expect(t("roles.permissions.toast.loadErrorTitle")).toBe(
      "Não foi possível carregar as permissões deste perfil. Feche o diálogo e tente novamente.",
    );
  });

  it("names the deleted role, not its code", () => {
    expect(
      t("roles.delete.toast.successDescription", {
        name: "Gestor de formação",
      }),
    ).toBe("Gestor de formação foi eliminado.");
  });

  it.each([
    [2, 1, "2 perfis atribuídos, 1 removido."],
    [1, 0, "1 perfil atribuído."],
    [0, 2, "2 perfis removidos."],
  ])("counts roles (%i added, %i removed)", (added, removed, text) => {
    expect(
      t("users.roleDialog.toasts.updatedDescription", { added, removed }),
    ).toBe(text);
  });

  it("counts permissions with the right gender", () => {
    const key = "roles.permissions.toast.updatedDescription";
    expect(t(key, { added: 1, removed: 0 })).toBe("1 permissão atribuída.");
    expect(t(key, { added: 2, removed: 1 })).toBe(
      "2 permissões atribuídas, 1 removida.",
    );
  });

  it.each([["users.roleDialog.selectedCount"], ["roles.permissions.selected"]])(
    "counts the selection in %s",
    (key) => {
      expect(t(key, { count: 0 })).toBe("Nenhum selecionado");
      expect(t(key, { count: 1 })).toBe("1 selecionado");
      expect(t(key, { count: 3 })).toBe("3 selecionados");
    },
  );

  it("holds no '(s)' and no title that starts with 'Erro ao'", () => {
    const bad = Object.entries(ptFlat)
      .filter(([, v]) => v.includes("(s)") || v.startsWith("Erro ao"))
      .map(([k, v]) => `${k}: ${v}`);
    expect(bad).toEqual([]);
  });

  it("holds no Brazilian or vague failure copy", () => {
    const bad = Object.entries(ptFlat)
      .filter(
        ([, v]) =>
          v.startsWith("Falha ao") ||
          v === "Erro desconhecido" ||
          /salv|detectad/i.test(v),
      )
      .map(([k, v]) => `${k}: ${v}`);
    expect(bad).toEqual([]);
  });

  it("has no toast text that is only 'Erro' or only an entity name", () => {
    const entities = ["Erro", "Departamento", "Perfil", "Aplicação", "Menu"];
    const bad = Object.entries(ptFlat)
      .filter(([k, v]) => /\.toasts?\./.test(k) && entities.includes(v))
      .map(([k, v]) => `${k}: ${v}`);
    expect(bad).toEqual([]);
  });
});
