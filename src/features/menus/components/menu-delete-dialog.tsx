"use client";

import {
  IGRPAlertDialog,
  IGRPIcon,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import { useDeleteMenu } from "@/features/applications/use-applications";
import { useServerErrorMessage } from "@/i18n/server-error";

interface MenuNodeSummary {
  code: string;
  name: string;
  type: string;
}

export interface MenuDeleteTarget extends MenuNodeSummary {
  children: MenuNodeSummary[];
}

interface MenuDeleteDialogProps {
  appCode: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  menuToDelete: MenuDeleteTarget;
}

const TYPE_ICON: Record<string, string> = {
  GROUP: "FolderTree",
  FOLDER: "Folder",
  MENU_PAGE: "FileText",
  EXTERNAL_PAGE: "ExternalLink",
};

const TYPE_SUFFIX = { GROUP: "Group", FOLDER: "Folder" } as const;

const VISIBLE_CHILDREN = 4;

export function MenuDeleteDialog({
  appCode,
  open,
  onOpenChange,
  menuToDelete,
}: MenuDeleteDialogProps) {
  const t = useTranslations("menus.delete");
  const serverError = useServerErrorMessage();
  const tc = useTranslations("common.actions");
  const tt = useTranslations("menus.types");
  const { igrpToast } = useIGRPToast();
  const { mutateAsync: deleteMenuAsync } = useDeleteMenu();

  const { children } = menuToDelete;
  const suffix =
    TYPE_SUFFIX[menuToDelete.type as keyof typeof TYPE_SUFFIX] ?? "Page";
  const hasChildren = children.length > 0;
  const hidden = children.length - VISIBLE_CHILDREN;

  async function confirmDelete() {
    try {
      const result = await deleteMenuAsync({
        appCode,
        menuCode: menuToDelete.code,
      });
      if (!result.success) {
        throw new Error(result.error);
      }

      igrpToast({
        id: "menus.delete",
        type: "success",
        title: t("successTitle"),
        description: t("success", { name: menuToDelete.name }),
      });
    } catch (error) {
      igrpToast({
        id: "menus.delete",
        type: "error",
        title: t("errorTitle"),
        // The server's reason (e.g. the menu is in use) beats the board's generic line.
        description:
          error instanceof Error && error.message
            ? serverError(error.message)
            : t("errorDescription", { name: menuToDelete.name }),
      });
      // The dialog stays open on a rejection.
      throw error;
    }
  }

  return (
    <IGRPAlertDialog
      variant="destructive"
      open={open}
      onOpenChange={onOpenChange}
      confirmText={menuToDelete.code}
      onAction={confirmDelete}
      title={t(`title${suffix}`, { name: menuToDelete.name })}
      description={t(
        menuToDelete.type in TYPE_SUFFIX ? "description" : "descriptionPage",
      )}
      cancelLabel={tc("cancel")}
      actionLabel={t(`confirm${suffix}`)}
    >
      <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-destructive/10 text-destructive">
            <IGRPIcon
              iconName={TYPE_ICON[menuToDelete.type] ?? "FileText"}
              className="size-4"
            />
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">
            {menuToDelete.name}
          </span>
          <span className="shrink-0 text-xs text-muted-foreground">
            {tt(suffix.toLowerCase() as "group" | "folder" | "page")}
          </span>
        </div>

        {hasChildren && (
          <ul
            aria-label={t("contents", { count: children.length })}
            className="mt-2 ml-3.5 flex flex-col gap-1.5 border-l border-destructive/30 pl-4"
          >
            {children.slice(0, VISIBLE_CHILDREN).map((child) => (
              <li
                key={child.code}
                className="flex items-center gap-2 text-sm text-muted-foreground"
              >
                <IGRPIcon
                  iconName={TYPE_ICON[child.type] ?? "FileText"}
                  className="size-3.5 shrink-0"
                />
                <span className="truncate">{child.name}</span>
              </li>
            ))}
            {hidden > 0 && (
              <li className="text-xs text-muted-foreground">
                {t("more", { count: hidden })}
              </li>
            )}
          </ul>
        )}
      </div>
    </IGRPAlertDialog>
  );
}
