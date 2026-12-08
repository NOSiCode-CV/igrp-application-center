import type { IGRPMenuItemArgs } from "@igrp/framework-next-types";
export function getNextMenuPosition(
  menus: IGRPMenuItemArgs[],
  parentCode?: string | null,
): number {
  const normalizedParent = parentCode ?? null;
  const siblings = menus.filter(
    (m) => (m.parentCode ?? null) === normalizedParent,
  );
  if (siblings.length === 0) return 0;
  return Math.max(...siblings.map((m) => m.position ?? 0)) + 1;
}
