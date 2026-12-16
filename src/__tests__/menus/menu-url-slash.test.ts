import { describe, expect, it } from "vitest";

import { makeMenuSchemas } from "@/features/menus/menu-schemas";

// The URL hint says «Começa por /»: create and edit enforce it on a page's relative URL.
const { createMenuSchema, updateMenuSchema } = makeMenuSchemas((key) => key);

const page = {
  name: "Relatórios",
  code: "RELATORIOS",
  type: "MENU_PAGE" as const,
  position: 0,
  status: "ACTIVE" as const,
  applicationCode: "APP",
};

const issueAt = (result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) => result.error?.issues.find((i) => i.path[0] === "pageSlug")?.message;

describe("menu page URL starts with /", () => {
  it("accepts /relatorios on create", () => {
    expect(
      createMenuSchema.safeParse({ ...page, pageSlug: "/relatorios" }).success,
    ).toBe(true);
  });

  it("refuses relatorios without the slash on create", () => {
    expect(
      issueAt(createMenuSchema.safeParse({ ...page, pageSlug: "relatorios" })),
    ).toBe("pageSlugSlash");
  });

  it("refuses it on edit too", () => {
    expect(
      issueAt(updateMenuSchema.safeParse({ ...page, pageSlug: "relatorios" })),
    ).toBe("pageSlugSlash");
  });

  it("leaves an external URL alone", () => {
    expect(
      createMenuSchema.safeParse({
        ...page,
        pageSlug: undefined,
        url: "https://exemplo.com",
      }).success,
    ).toBe(true);
  });
});
