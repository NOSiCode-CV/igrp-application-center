"use client";

import { Fragment, useEffect, useState } from "react";

import {
  type Announcements,
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { IGRPMenuItemArgs } from "@igrp/framework-next-types";
import {
  IGRPButton,
  IGRPEmptyState,
  IGRPInlineError,
  IGRPLoadingState,
  Separator,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import type {
  ApplicationDTO,
  MenuType,
  Status,
} from "@igrp/platform-access-management-client-ts";
import { useTranslations } from "next-intl";

import { isSystemApp } from "@/features/applications/app-utils";
import {
  useMenus,
  useUpdateMenu,
} from "@/features/applications/use-applications";
import type { MenuMove } from "@/features/menus/menu-hierarchy";
import {
  resolveMenuDrop,
  resolveMenuStep,
  siblingsOf,
} from "@/features/menus/menu-hierarchy";
import { useErrorMessage, useServerErrorMessage } from "@/i18n/server-error";
import { statusSchema } from "@/schemas/global";

import { MenuDeleteDialog, type MenuDeleteTarget } from "./menu-delete-dialog";
import { MenuFormDialog } from "./menu-form-dialog";
import { SortableMenuItem } from "./menu-sortable-item";
import { MenuTreeContext } from "./menu-tree-context";

export function MenuList({ app }: { app: ApplicationDTO }) {
  const t = useTranslations("menus");
  const tc = useTranslations("common.actions");
  const serverError = useServerErrorMessage();
  const errorMessage = useErrorMessage();
  const { code } = app;
  const {
    data: appMenus,
    isLoading,
    error: errorGetMenus,
    refetch,
  } = useMenus(code);
  const [moveStatus, setMoveStatus] = useState("");
  const [menus, setMenus] = useState<IGRPMenuItemArgs[]>([]);
  const [openFormDialog, setOpenFormDialog] = useState(false);
  const [openTypeFormDialog, setOpenTypeFormDialog] = useState<
    "edit" | "view" | undefined
  >();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState<
    IGRPMenuItemArgs | undefined
  >();
  const [menuToDelete, setMenuToDelete] = useState<MenuDeleteTarget | null>(
    null,
  );

  const { igrpToast } = useIGRPToast();
  const updateMenuMutation = useUpdateMenu();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    if (appMenus) {
      const sorted = [...appMenus].sort(
        (
          a: IGRPMenuItemArgs & { sortOrder?: number },
          b: IGRPMenuItemArgs & { sortOrder?: number },
        ) => {
          const aOrder = a.position ?? a.sortOrder ?? 0;
          const bOrder = b.position ?? b.sortOrder ?? 0;
          return aOrder - bOrder;
        },
      );
      setMenus(sorted);
    }
  }, [appMenus]);

  if (isLoading)
    return <IGRPLoadingState label={t("list.loading")} showLabel />;

  if (errorGetMenus) {
    return (
      <IGRPInlineError
        title={t("list.loadError")}
        message={errorMessage(errorGetMenus)}
        retryLabel={tc("retry")}
        onRetry={() => void refetch()}
      />
    );
  }

  function handleView(menu: IGRPMenuItemArgs) {
    setSelectedMenu(menu);
    setOpenFormDialog(true);
    setOpenTypeFormDialog("view");
  }

  const handleEdit = (menu: IGRPMenuItemArgs) => {
    setSelectedMenu(menu);
    setOpenFormDialog(true);
    setOpenTypeFormDialog("edit");
  };

  const handleDelete = (code: string, name: string) => {
    const menu = menus.find((m) => m.code === code);
    const children = menus
      .filter(
        (m) => m.parentCode === code && m.status !== statusSchema.enum.DELETED,
      )
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .map((m) => ({ code: m.code, name: m.name, type: m.type }));
    setMenuToDelete({ code, name, type: menu?.type ?? "MENU_PAGE", children });
    setDeleteDialogOpen(true);
  };

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;

    const liveMenus = menus.filter(
      (m) => m.status !== statusSchema.enum.DELETED,
    );
    const drop = resolveMenuDrop(liveMenus, String(active.id), String(over.id));

    if (!drop.ok) {
      if (drop.reason === "invalidParent") {
        igrpToast({
          id: "menus.reorder",
          type: "warning",
          title: t("reorder.notAllowedTitle"),
          description: t("reorder.notAllowed"),
        });
      }
      return;
    }

    await applyMenuChanges(drop.changes, String(active.id));
  }

  async function moveMenu(menuCode: string, direction: "up" | "down") {
    const liveMenus = menus.filter(
      (m) => m.status !== statusSchema.enum.DELETED,
    );
    const step = resolveMenuStep(liveMenus, menuCode, direction);
    if (step.ok) await applyMenuChanges(step.changes, menuCode);
  }

  // Shared by the drag end and the move up / down actions.
  async function applyMenuChanges(changes: MenuMove[], movedCode: string) {
    const changedMenus = changes.flatMap((change) => {
      const menu = menus.find((m) => m.code === change.code);
      return menu ? [{ menu, change }] : [];
    });
    const movedByCode = new Map(
      changedMenus.map(({ menu, change }) => [
        menu.code,
        {
          ...menu,
          parentCode: change.parentCode ?? undefined,
          position: change.position,
        },
      ]),
    );

    setMenus((prev) => prev.map((m) => movedByCode.get(m.code) ?? m));

    try {
      const results = await Promise.all(
        changedMenus.map(({ menu, change }) =>
          updateMenuMutation.mutateAsync({
            appCode: app.code,
            menuCode: menu.code,
            data: {
              name: menu.name,
              icon: menu.icon,
              code: menu.code,
              type: menu.type as MenuType,
              status: menu.status as Status,
              url: menu.url,
              pageSlug: menu.pageSlug,
              parentCode: change.parentCode,
              target: menu.target,
              position: change.position,
            },
          }),
        ),
      );

      const failed = results.find((result) => !result.success);
      if (failed) {
        throw new Error(failed.error);
      }

      const moved = movedByCode.get(movedCode);
      if (moved) {
        const group = siblingsOf(
          menus
            .filter((m) => m.status !== statusSchema.enum.DELETED)
            .map((m) => movedByCode.get(m.code) ?? m),
          moved.parentCode ?? null,
        );
        setMoveStatus(
          t("reorder.moved", {
            name: moved.name,
            position: group.findIndex((m) => m.code === movedCode) + 1,
            total: group.length,
          }),
        );
      }

      igrpToast({
        id: "menus.reorder",
        type: "success",
        title: t("reorder.updatedTitle"),
        description: t("reorder.updated"),
      });
    } catch (error) {
      console.error("[menus] reorder failed", error);

      igrpToast({
        id: "menus.reorder",
        type: "error",
        title: t("reorder.errorTitle"),
        description:
          error instanceof Error
            ? serverError(error.message)
            : t("reorder.error"),
      });

      if (appMenus) {
        const sorted = [...appMenus].sort(
          (
            a: IGRPMenuItemArgs & { sortOrder?: number },
            b: IGRPMenuItemArgs & { sortOrder?: number },
          ) => {
            const aOrder = a.position ?? a.sortOrder ?? 0;
            const bOrder = b.position ?? b.sortOrder ?? 0;
            return aOrder - bOrder;
          },
        );
        setMenus(sorted);
      }
    }
  }

  const nameOf = (id: unknown) =>
    menus.find((m) => m.code === String(id))?.name ?? String(id);
  const announcements: Announcements = {
    onDragStart: ({ active }) => t("dnd.pickedUp", { name: nameOf(active.id) }),
    onDragOver: ({ active, over }) =>
      over
        ? t("dnd.movedOver", { name: nameOf(active.id), over: nameOf(over.id) })
        : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? t("dnd.dropped", { name: nameOf(active.id), over: nameOf(over.id) })
        : t("dnd.cancelled", { name: nameOf(active.id) }),
    onDragCancel: ({ active }) =>
      t("dnd.cancelled", { name: nameOf(active.id) }),
  };

  const handleAddChild = (parentMenu: IGRPMenuItemArgs) => {
    setSelectedMenu({
      ...parentMenu,
      parentCode: parentMenu.code,
      code: "",
      name: "",
      icon: "",
      url: "",
      pageSlug: "",
      type: parentMenu.type === "GROUP" ? "FOLDER" : "MENU_PAGE",
    } as IGRPMenuItemArgs);
    setOpenFormDialog(true);
    setOpenTypeFormDialog(undefined);
  };

  const canEdit = !isSystemApp(app);

  function openCreate() {
    setSelectedMenu(undefined);
    setOpenFormDialog(true);
    setOpenTypeFormDialog(undefined);
  }

  const filteredMenus = menus.filter(
    (menu) => menu.status !== statusSchema.enum.DELETED,
  );

  const groupMenus = filteredMenus.filter(
    (menu) => !menu.parentCode && menu.type === "GROUP",
  );

  const folderMenus = filteredMenus.filter((menu) => menu.type === "FOLDER");

  const rootMenus = filteredMenus.filter((menu) => !menu.parentCode);
  const menuEmpty = filteredMenus.length === 0;

  const handleAddInternalPage = (parentMenu: IGRPMenuItemArgs) => {
    setSelectedMenu({
      parentCode: parentMenu.code,
      code: "",
      name: "",
      icon: "AppWindow",
      type: "MENU_PAGE",
      status: "ACTIVE",
      applicationCode: app.code,
    } as IGRPMenuItemArgs);
    setOpenFormDialog(true);
    setOpenTypeFormDialog(undefined);
  };

  const handleAddExternalPage = (parentMenu: IGRPMenuItemArgs) => {
    setSelectedMenu({
      parentCode: parentMenu.code,
      code: "",
      name: "",
      icon: "AppWindow",
      type: "EXTERNAL_PAGE",
      status: "ACTIVE",
      applicationCode: app.code,
    } as IGRPMenuItemArgs);
    setOpenFormDialog(true);
    setOpenTypeFormDialog(undefined);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold tracking-tight">
            {t("list.title")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("list.description")}
          </p>
        </div>
        {canEdit && !menuEmpty && (
          <IGRPButton
            showIcon
            iconName="ListPlus"
            size="sm"
            onClick={openCreate}
          >
            {t("list.new")}
          </IGRPButton>
        )}
      </div>

      <div className="overflow-hidden rounded-md border">
        {menuEmpty ? (
          <IGRPEmptyState
            kind={canEdit ? "first-time" : "no-data"}
            title={t("list.emptyTitle")}
            description={
              canEdit
                ? t("list.emptyDescription")
                : t("list.systemEmptyDescription")
            }
            action={
              canEdit ? (
                <IGRPButton showIcon iconName="Plus" onClick={openCreate}>
                  {t("list.createFirst")}
                </IGRPButton>
              ) : undefined
            }
          />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            accessibility={{
              announcements,
              screenReaderInstructions: { draggable: t("dnd.instructions") },
            }}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={rootMenus.map((m) => m.code)}
              strategy={verticalListSortingStrategy}
            >
              <MenuTreeContext
                value={{
                  app,
                  allMenus: filteredMenus,
                  onView: handleView,
                  onEdit: handleEdit,
                  onAddChild: handleAddChild,
                  onDelete: handleDelete,
                  onMoveUp: canEdit ? (m) => moveMenu(m.code, "up") : undefined,
                  onMoveDown: canEdit
                    ? (m) => moveMenu(m.code, "down")
                    : undefined,
                  onAddInternalPage: handleAddInternalPage,
                  onAddExternalPage: handleAddExternalPage,
                }}
              >
                {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for form controls; this names a tree of rows */}
                <div role="group" aria-label={t("list.ariaLabel")}>
                  {rootMenus.map((menu, index) => (
                    <Fragment key={menu.code}>
                      {index > 0 && <Separator />}
                      <SortableMenuItem menu={menu} />
                    </Fragment>
                  ))}
                </div>
              </MenuTreeContext>
            </SortableContext>
          </DndContext>
        )}
      </div>

      <div role="status" className="sr-only">
        {moveStatus}
      </div>

      <MenuFormDialog
        appCode={app.code}
        open={openFormDialog}
        onOpenChange={(open) => {
          setOpenFormDialog(open);
          if (!open) {
            setSelectedMenu(undefined);
            setOpenTypeFormDialog(undefined);
          }
        }}
        menu={selectedMenu}
        setMenus={setMenus}
        allMenus={menus}
        groupMenus={groupMenus}
        folderMenus={folderMenus}
        openType={openTypeFormDialog}
        onView={handleView}
      />

      {menuToDelete && (
        <MenuDeleteDialog
          appCode={app.code}
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          menuToDelete={menuToDelete}
        />
      )}
    </div>
  );
}
