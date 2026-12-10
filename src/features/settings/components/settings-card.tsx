"use client";

import type { Route } from "next";
import Link from "next/link";

import {
  cn,
  IGRPIcon,
  type IGRPIconName,
} from "@igrp/igrp-framework-react-design-system";

const ACCENTS = {
  primary: "bg-primary-subtle text-primary-subtle-foreground",
  info: "bg-info-subtle text-info-subtle-foreground",
  success: "bg-success-subtle text-success-subtle-foreground",
  warning: "bg-warning-subtle text-warning-subtle-foreground",
} as const;

export type SettingsAccent = keyof typeof ACCENTS;

export interface SettingsItem {
  id: string;
  title: string;
  description: string;
  icon: IGRPIconName;
  href: Route | string;
  accent?: SettingsAccent;
}

interface SettingsCardProps {
  item: SettingsItem;
}

export function SettingsCard({ item }: SettingsCardProps) {
  return (
    <Link
      href={item.href as Route}
      className="group relative flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/50 focus-visible:focus-ring motion-reduce:transition-none"
    >
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg",
            ACCENTS[item.accent ?? "primary"],
          )}
        >
          <IGRPIcon iconName={item.icon} className="size-5" />
        </div>
        <h2 className="min-w-0 text-sm font-semibold text-foreground group-hover:text-link">
          {item.title}
        </h2>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground text-pretty">
        {item.description}
      </p>
    </Link>
  );
}
