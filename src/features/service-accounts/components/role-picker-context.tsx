"use client";

import { createContext, type ReactNode, use, useState } from "react";

/** Lets the detail header's «Editar perfis» open the roles section's M22 picker. */
const RolePickerContext = createContext<{
  open: boolean;
  setOpen: (open: boolean) => void;
} | null>(null);

export function RolePickerProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <RolePickerContext value={{ open, setOpen }}>{children}</RolePickerContext>
  );
}

/** The shared picker state inside the detail page, else a local one. */
export function useRolePickerState(): [boolean, (open: boolean) => void] {
  const shared = use(RolePickerContext);
  const [local, setLocal] = useState(false);
  return shared ? [shared.open, shared.setOpen] : [local, setLocal];
}

export function useOpenRolePicker(): (() => void) | undefined {
  const shared = use(RolePickerContext);
  return shared ? () => shared.setOpen(true) : undefined;
}
