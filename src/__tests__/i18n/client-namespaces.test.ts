// IGRPRootLayout sends the browser only `i18n.clientNamespaces`; a Client
// Component reading any other namespace renders raw keys (seen on home after
// the v3 template set ["auth", "errors"]).

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => new Map(),
  headers: async () => new Headers(),
}));
vi.mock("@/lib/dal", () => ({ getLayoutConfig: async () => ({}) }));

import { i18n } from "@/i18n";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory())
      return entry.name === "__tests__" ? [] : sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)
      ? [path]
      : [];
  });
}

function clientNamespaces(): Map<string, string> {
  const used = new Map<string, string>();
  for (const file of sourceFiles(join(process.cwd(), "src"))) {
    const text = readFileSync(file, "utf8");
    if (!/^\s*["']use client["']/m.test(text)) continue;
    for (const match of text.matchAll(/useTranslations\(\s*["']([A-Za-z]+)/g)) {
      used.set(match[1], file);
    }
  }
  return used;
}

describe("client message namespaces", () => {
  it("sends the browser every namespace a Client Component reads", () => {
    const sent = i18n.clientNamespaces;
    const missing = [...clientNamespaces()].filter(
      ([namespace]) => sent !== undefined && !sent.includes(namespace),
    );
    expect(missing).toEqual([]);
    // It reads every source file: past 5 s on a loaded machine (seen at 5.07 s).
  }, 30_000);
});
