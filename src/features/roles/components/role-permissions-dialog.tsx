"use client";

import { useEffect, useMemo, useState } from "react";

import { useIGRPFormat } from "@igrp/framework-next/i18n/client";
import {
  Badge,
  Checkbox,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  IGRPBadge,
  IGRPButton,
  IGRPListToolbarSearch,
  IGRPLoadingState,
  useIGRPToast,
} from "@igrp/igrp-framework-react-design-system";
import {
  type ColumnFiltersState,
  type PaginationState,
  useTable,
} from "@tanstack/react-table";
import { useTranslations } from "next-intl";

import {
  type SelectableColumnDef,
  SelectableDataTable,
  type SelectableFilterFn,
  selectableTableFeatures,
} from "@/components/data-table/selectable-data-table";
import {
  saveMembership,
  useMembershipEditor,
} from "@/components/data-table/use-membership-editor";
import {
  useAddPermissionsToRole,
  useDepartmentPermissions,
  usePermissionsByRole,
  useRemovePermissionsFromRole,
} from "@/features/departments/use-departments";
import {
  diffPermissions,
  type PermissionLike,
} from "@/features/roles/permission-diff";
import type { RoleArgs } from "@/features/roles/role-schemas";
import { useServerErrorMessage } from "@/i18n/server-error";

// Local mirror of the SDK's `PermissionDTO` (not re-exported by the package).
const multiColumnFilterFn: SelectableFilterFn<PermissionLike> = (
  row,
  _columnId,
  filterValue,
) => {
  const term = String(filterValue ?? "")
    .toLowerCase()
    .trim();
  if (!term) return true;
  const name = String(row.original?.name ?? "").toLowerCase();
  const desc = String(row.original?.description ?? "").toLowerCase();
  return name.includes(term) || desc.includes(term);
};

type PermissionsTranslator = ReturnType<
  typeof useTranslations<"roles.permissions">
>;

const makeColumns = (
  t: PermissionsTranslator,
): SelectableColumnDef<PermissionLike>[] => [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label={t("selectAll")}
        className="ring ring-current/50"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label={t("selectOne", { name: row.original.name })}
        className="ring ring-current/50"
      />
    ),
    size: 28,
  },
  {
    header: t("columnName"),
    accessorKey: "name",
    cell: ({ row }) => (
      <div className="font-medium">{row.getValue("name")}</div>
    ),
    filterFn: multiColumnFilterFn,
    enableColumnFilter: true,
  },
  {
    header: t("columnDescription"),
    accessorKey: "description",
    cell: ({ row }) => (
      <div>{row.getValue("description") || t("noDescription")}</div>
    ),
  },
];

const getRowKey = (r: PermissionLike) => String(r.id ?? r.name);
const NO_PERMISSIONS: PermissionLike[] = [];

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
  const { compare } = useIGRPFormat();
  const columns = useMemo(() => makeColumns(t), [t]);
  const { igrpToast } = useIGRPToast();

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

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

  const allPermissions = useMemo(() => {
    return ((departmentPermissions ?? []) as PermissionLike[]).sort((a, b) =>
      compare(a.name, b.name),
    );
  }, [departmentPermissions, compare]);

  // SDK declares `getPermissionsByRole` as `ApiResponse<any>`; cast at boundary.
  const existing = (
    Array.isArray(permissionByRole) ? permissionByRole : NO_PERMISSIONS
  ) as PermissionLike[];

  const { rowSelection, setRowSelection, toAdd, toRemove, hasChanges } =
    useMembershipEditor({
      rows: allPermissions,
      existing,
      getKey: getRowKey,
      diff: diffPermissions,
    });

  const table = useTable({
    features: selectableTableFeatures,
    data: allPermissions,
    columns,

    getRowId: (row) => getRowKey(row),

    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onPaginationChange: setPagination,
    onColumnFiltersChange: setColumnFilters,
    state: { pagination, columnFilters, rowSelection },
  });

  const selectedCount = table.getSelectedRowModel().rows.length;

  const isLoading = isLoadingDepartment || isLoadingPermissionsByRole;

  async function onSubmit() {
    if (!hasChanges) {
      igrpToast({
        id: "roles.permissions-save",
        type: "info",
        title: t("toast.noChangesTitle"),
        description: t("toast.noChangesDescription"),
      });
      return;
    }

    try {
      await saveMembership(
        { toAdd, toRemove },
        (permissionCodes) =>
          addPermissions({
            departmentCode,
            roleCode: role.code,
            permissionCodes,
          }),
        (permissionCodes) =>
          removePermissions({
            departmentCode,
            roleCode: role.code,
            permissionCodes,
          }),
      );

      igrpToast({
        id: "roles.permissions-save",
        type: "success",
        title: t("toast.updatedTitle"),
        description: t("toast.updatedDescription", {
          added: toAdd.length,
          removed: toRemove.length,
        }),
      });

      onOpenChange(false);
    } catch (error) {
      igrpToast({
        id: "roles.permissions-save",
        type: "error",
        title: t("toast.errorTitle"),
        description:
          error instanceof Error
            ? serverError(error.message)
            : t("toast.unknownError"),
      });
    }
  }

  useEffect(() => {
    if (errorPermissionsByRole) {
      igrpToast({
        id: "roles.permissions-load",
        type: "error",
        title: t("toast.loadErrorTitle"),
      });
    }
  }, [errorPermissionsByRole, igrpToast, t]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange} modal>
      <DialogContent className="md:min-w-2xl max-h-[95vh]">
        <DialogHeader>
          <DialogTitle className="text-base">
            {t("title")} <IGRPBadge>{role.name}</IGRPBadge>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 min-w-0 overflow-x-hidden">
          <section className="flex flex-col gap-10 max-w-full px-2y">
            <div className="flex flex-col gap-4">
              <div className="py-4">
                {/* shortcut: sem botão de limpar nem Escape no DS (pedido D4 em plan.md §3), repor quando o IGRPListToolbarSearch/IGRPInputSearch os tiver. */}
                <IGRPListToolbarSearch
                  value={
                    (table.getColumn("name")?.getFilterValue() ?? "") as string
                  }
                  onValueChange={(v) =>
                    table.getColumn("name")?.setFilterValue(v)
                  }
                  placeholder={t("filterPlaceholder")}
                />
              </div>

              <div className="flex items-center justify-between gap-3 px-3">
                <Badge>{t("selected", { count: selectedCount })}</Badge>
              </div>
              {isLoading ? (
                <IGRPLoadingState label={t("loading")} showLabel />
              ) : (
                <SelectableDataTable
                  table={table}
                  columnCount={columns.length}
                  rowsPerPageLabel={t("rowsPerPage")}
                />
              )}

              <div className="flex justify-end gap-2">
                <IGRPButton
                  variant="default"
                  onClick={onSubmit}
                  disabled={!hasChanges || isAdding || isRemoving}
                  size="sm"
                  iconName="Save"
                  showIcon
                >
                  {t("save")}
                </IGRPButton>
              </div>
            </div>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
