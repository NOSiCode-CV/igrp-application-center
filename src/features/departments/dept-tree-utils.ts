import type { DepartmentDTO } from "@igrp/platform-access-management-client-ts";

export type DepartmentWithChildren = DepartmentDTO & {
  children?: DepartmentWithChildren[];
};

export function buildTree(
  depts: DepartmentDTO[] | undefined,
): DepartmentWithChildren[] {
  if (!depts?.length) return [];

  const map = new Map<string, DepartmentWithChildren>();
  for (const d of depts) map.set(d.code, { ...d, children: [] });

  const roots: DepartmentWithChildren[] = [];
  for (const d of depts) {
    const node = map.get(d.code);
    if (!node) continue;
    const parent = d.parentCode ? map.get(d.parentCode) : undefined;
    if (parent) parent.children?.push(node);
    else roots.push(node);
  }
  return roots;
}

export function filterTree(
  depts: DepartmentWithChildren[],
  term: string,
): DepartmentWithChildren[] {
  if (!term) return depts;
  const needle = term.toLowerCase();

  const walk = (nodes: DepartmentWithChildren[]): DepartmentWithChildren[] => {
    const out: DepartmentWithChildren[] = [];
    for (const node of nodes) {
      const self =
        node.name.toLowerCase().includes(needle) ||
        node.code.toLowerCase().includes(needle);
      const kids = node.children ? walk(node.children) : [];
      if (self || kids.length > 0) out.push({ ...node, children: kids });
    }
    return out;
  };

  return walk(depts);
}

/** Departments below `code` at any depth; `seen` stops a parentCode cycle. */
/** Every department below `code`, at any depth; the API deletes them with it. */
export function descendantsOf(
  code: string,
  depts: DepartmentDTO[],
): DepartmentDTO[] {
  const seen = new Set([code]);
  const found: DepartmentDTO[] = [];
  const queue = [code];
  for (let c = queue.pop(); c !== undefined; c = queue.pop()) {
    for (const d of depts) {
      if (d.parentCode === c && !seen.has(d.code)) {
        seen.add(d.code);
        found.push(d);
        queue.push(d.code);
      }
    }
  }
  return found;
}

export function countDescendants(code: string, depts: DepartmentDTO[]): number {
  return descendantsOf(code, depts).length;
}
