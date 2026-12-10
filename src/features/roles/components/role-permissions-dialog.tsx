"use client";

import { useEffect, useMemo, useState } from "react";

import {
  type ColumnDef,
  IGRPBadge,
  IGRPDataTable,
  IGRPDataTableCellCheckbox,
  IGRPDataTableHeaderRowsSelect,
  IGRPDialogFormFooter,
  IGRPFormDialog,
  IGRPInputSearch,
  IGRPLoadingState,
  type RowSelectionState,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import { useTranslations } from "next-intl";

import type { ActionResult } from "@/actions/types";
import {
  useAddPermissionsToRole,
  useDepartmentPermissions,
  usePermissionsByRole,
  useRemovePermissionsFromRole,
} from "@/features/departments/use-departments";
import type { RoleArgs } from "@/features/roles/role-schemas";
import { useServerErrorMessage } from "@/i18n/server-error";

const FORM_ID = "role-permissions-form";

/** A permission as the dialog sees it; the API identifies it by `name`. */
interface PermissionLike {
  id?: number;
  name: string;
  description?: string | null;
}

const NO_PERMISSIONS: PermissionLike[] = [];
const PAGE_SIZES = [10, 20, 50];
const norm = (s: string) => s.trim().toLowerCase();
const getRowId = (p: PermissionLike) => p.name;

/** Adds first, then removes; throws the API's message when either refuses. */
async function save(
  toAdd: string[],
  toRemove: string[],
  add: (codes: string[]) => Promise<ActionResult<unknown>>,
  remove: (codes: string[]) => Promise<ActionResult<unknown>>,
) {
  for (const [codes, run] of [
    [toAdd, add],
    [toRemove, remove],
  ] as const) {
    if (!codes.length) continue;
    const result = await run(codes);
    if (!result.success) throw new Error(result.error);
  }
}

interface RoleDetailsProps {
  departmentCode: string;
  role: RoleArgs;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RoleDetails({
  departmentCode,
  role,
  open,
  onOpenChange,
}: RoleDetailsProps) {
  const t = useTranslations("roles.permissions");
  const serverError = useServerErrorMessage();
  const { igrpToast } = useIGRPToast();
  const [search, setSearch] = useState("");
  // null: untouched, the selection is the role's own permissions.
  const [edited, setEdited] = useState<RowSelectionState | null>(null);

  const { data: departmentPermissions, isLoading: isLoadingDepartment } =
    useDepartmentPermissions(departmentCode);
  const {
    data: permissionByRole,
    isLoading: isLoadingPermissionsByRole,
    error: errorPermissionsByRole,
  } = usePermissionsByRole(departmentCode, role.code);
  const { mutateAsync: addPermissions, isPending: isAdding } =
    useAddPermissionsToRole();
  const { mutateAsync: removePermissions, isPending: isRemoving } =
    useRemovePermissionsFromRole();

  const allPermissions = useMemo(
    () =>
      [...((departmentPermissions ?? []) as PermissionLike[])].sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
    [departmentPermissions],
  );
  // SDK declares `getPermissionsByRole` as `ApiResponse<any>`; cast at boundary.
  const existing = (
    Array.isArray(permissionByRole) ? permissionByRole : NO_PERMISSIONS
  ) as PermissionLike[];

  const existingNames = useMemo(
    () => new Map(existing.map((p) => [norm(p.name), p.name])),
    [existing],
  );
  const rowSelection = useMemo(() => {
    if (edited) return edited;
    const seeded: RowSelectionState = {};
    for (const p of allPermissions)
      if (existingNames.has(norm(p.name))) seeded[p.name] = true;
    return seeded;
  }, [edited, allPermissions, existingNames]);

  const selected = allPermissions.filter((p) => rowSelection[p.name]);
  const selectedNames = new Set(selected.map((p) => norm(p.name)));
  const toAdd = selected
    .filter((p) => !existingNames.has(norm(p.name)))
    .map((p) => p.name);
  const toRemove = [...existingNames]
    .filter(([n]) => !selectedNames.has(n))
    .map(([, name]) => name);
  const hasChanges = toAdd.length > 0 || toRemove.length > 0;

  const rows = useMemo(() => {
    const term = norm(search);
    if (!term) return allPermissions;
    return allPermissions.filter(
      (p) =>
        norm(p.name).includes(term) || norm(p.description ?? "").includes(term),
    );
  }, [allPermissions, search]);

  const columns = useMemo<ColumnDef<PermissionLike, unknown>[]>(
    () => [
      // shortcut: the DS `selection` column names every box «Selecionar linha» and ignores
      // getRowLabel, so this column names each one «Selecionar {código}»; drop it when the DS does.
      {
        id: "select",
        header: ({ table }) => <IGRPDataTableHeaderRowsSelect table={table} />,
        cell: ({ row }) => (
          <IGRPDataTableCellCheckbox
            row={row}
            label={t("selectOne", { name: row.original.name })}
          />
        ),
        enableSorting: false,
        size: 40,
      },
      {
        id: "name",
        accessorKey: "name",
        header: t("columnName"),
        cell: ({ row }) => (
          <span className="font-medium">{row.original.name}</span>
        ),
      },
      {
        id: "description",
        accessorKey: "description",
        header: t("columnDescription"),
        cell: ({ row }) => row.original.description || t("noDescription"),
      },
    ],
    [t],
  );

  useEffect(() => {
    if (errorPermissionsByRole) {
      igrpToast({
        id: "roles.permissions-load",
        type: "error",
        title: t("toast.loadErrorTitle"),
      });
    }
  }, [errorPermissionsByRole, igrpToast, t]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!hasChanges) return;
    const args = { departmentCode, roleCode: role.code };
    try {
      await save(
        toAdd,
        toRemove,
        (permissionCodes) => addPermissions({ ...args, permissionCodes }),
        (permissionCodes) => removePermissions({ ...args, permissionCodes }),
      );
    } catch (error) {
      // The dialog stays open so the selection is not lost.
      igrpToast({
        id: "roles.permissions-save",
        type: "error",
        title: t("toast.errorTitle"),
        description:
          error instanceof Error
            ? serverError(error.message)
            : t("toast.unknownError"),
      });
      return;
    }
    igrpToast({
      id: "roles.permissions-save",
      type: "success",
      title: t("toast.updatedTitle"),
      description: t("toast.updatedDescription", {
        added: toAdd.length,
        removed: toRemove.length,
      }),
    });
    setEdited(null);
    onOpenChange(false);
  }

  return (
    <IGRPFormDialog
      size="lg"
      open={open}
      onOpenChange={(next) => {
        if (!next) setEdited(null);
        onOpenChange(next);
      }}
      title={t("title", { role: role.name })}
      dirtyGuard
      dirty={hasChanges}
      footer={
        <IGRPDialogFormFooter
          form={FORM_ID}
          submitLabel={t("save")}
          pending={isAdding || isRemoving}
          submitDisabledReason={hasChanges ? undefined : t("noChanges")}
        />
      }
    >
      <form
        id={FORM_ID}
        noValidate
        onSubmit={onSubmit}
        className="flex flex-col gap-4"
      >
        <IGRPInputSearch
          aria-label={t("searchLabel")}
          placeholder={t("searchLabel")}
          className="w-full max-w-sm"
          value={search}
          setValueChange={setSearch}
          submit={false}
        />
        <IGRPBadge className="self-start">
          {t("selected", { count: selected.length })}
        </IGRPBadge>
        {isLoadingDepartment || isLoadingPermissionsByRole ? (
          <IGRPLoadingState label={t("loading")} showLabel />
        ) : (
          <IGRPDataTable<PermissionLike, unknown>
            columns={columns}
            data={rows}
            getRowId={getRowId}
            rowSelection={rowSelection}
            onRowSelectionChange={(updater) =>
              setEdited(
                typeof updater === "function" ? updater(rowSelection) : updater,
              )
            }
            showPagination
            pagination={{ pageSizeOptions: PAGE_SIZES }}
            tableHeaderClassName="bg-muted"
          />
        )}
      </form>
    </IGRPFormDialog>
  );
}
